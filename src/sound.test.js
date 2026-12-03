import { afterEach, describe, expect, it } from "vitest";
import { playAnswer, playBuzz, setSoundEnabled } from "./sound.js";

describe("sound", () => {
  const previous = globalThis.AudioContext;

  afterEach(() => {
    setSoundEnabled(true);
    if (previous) globalThis.AudioContext = previous;
    else delete globalThis.AudioContext;
  });

  it("stamps a chime for a hit and a buzz for a miss, and stays quiet when sound is off", () => {
    const nodes = [];
    class FakeContext {
      constructor() {
        this.currentTime = 0;
        this.sampleRate = 8000;
        this.state = "running";
        this.destination = {};
      }
      resume() {}
      createOscillator() {
        const node = {
          kind: "osc",
          type: "sine",
          frequency: {
            setValueAtTime() {},
            exponentialRampToValueAtTime() {},
          },
          connect() {
            return this;
          },
          start() {},
          stop() {},
        };
        nodes.push(node);
        return node;
      }
      createGain() {
        return {
          gain: {
            setValueAtTime() {},
            exponentialRampToValueAtTime() {},
            value: 0,
          },
          connect() {
            return this;
          },
        };
      }
      createBuffer(_channels, length) {
        return { getChannelData: () => new Float32Array(length) };
      }
      createBufferSource() {
        const node = {
          kind: "noise",
          connect() {
            return this;
          },
          start() {},
        };
        nodes.push(node);
        return node;
      }
      createBiquadFilter() {
        return {
          type: "",
          frequency: { value: 0 },
          connect() {
            return this;
          },
        };
      }
    }

    globalThis.AudioContext = FakeContext;
    playAnswer(true, 2);
    expect(nodes.filter((node) => node.kind === "noise")).toHaveLength(1);
    expect(nodes.filter((node) => node.kind === "osc")).toHaveLength(4);

    const afterChime = nodes.length;
    playAnswer(false, 0);
    const added = nodes.slice(afterChime);
    expect(added.filter((node) => node.kind === "noise")).toHaveLength(1);
    expect(added.filter((node) => node.kind === "osc").map((node) => node.type)).toEqual(["square", "square"]);

    const before = nodes.length;
    setSoundEnabled(false);
    playAnswer(true, 2);
    playBuzz();
    expect(nodes).toHaveLength(before);
  });
});
