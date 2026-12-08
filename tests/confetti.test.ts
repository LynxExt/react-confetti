import { afterEach, expect, mock, spyOn, test } from "bun:test";
import Confetti from "../src/index";

const clearRect = mock();
const fillRect = mock();
const cancelAnimationFrame = mock();
const canvas = {
	clientWidth: 450,
	clientHeight: 300,
	width: 0,
	height: 0,
	getContext: () => ({
		clearRect,
		fillRect,
		translate() {},
		rotate() {},
		resetTransform() {},
	}),
};

mock.module("react", () => ({
	useRef: () => ({ current: canvas }),
	useEffect: (effect: () => void) => effect(),
}));
mock.module("react/jsx-runtime", () => ({ jsx: mock() }));

const originalDescriptors = Object.getOwnPropertyDescriptors(globalThis);

afterEach(() => {
	mock.restore();
	for (const name of [
		"innerWidth",
		"innerHeight",
		"requestAnimationFrame",
		"cancelAnimationFrame",
	]) {
		const original = originalDescriptors[name];
		if (original) Object.defineProperty(globalThis, name, original);
		else Reflect.deleteProperty(globalThis, name);
	}
});

test("draws one burst in the displayed canvas and stops when it finishes", () => {
	const frames: FrameRequestCallback[] = [];
	Object.defineProperties(globalThis, {
		innerWidth: { configurable: true, value: 2560 },
		innerHeight: { configurable: true, value: 1440 },
		requestAnimationFrame: {
			configurable: true,
			value: (callback: FrameRequestCallback) => frames.push(callback),
		},
		cancelAnimationFrame: { configurable: true, value: cancelAnimationFrame },
	});
	let time = 0;
	spyOn(Date, "now").mockImplementation(() => time);
	spyOn(Math, "random").mockReturnValue(0.25);

	Confetti({ mode: "boom", particleCount: 80 });
	time += 17;
	frames.shift()?.(time);

	expect(clearRect).toHaveBeenCalledWith(0, 0, 450, 300);
	expect(fillRect).toHaveBeenCalledTimes(80);

	for (let frame = 0; frame < 250 && !cancelAnimationFrame.mock.calls.length; frame++) {
		time += 17;
		frames.shift()?.(time);
	}
	expect(cancelAnimationFrame).toHaveBeenCalledTimes(1);
});
