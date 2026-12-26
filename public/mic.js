// hands the sound of the microphone over in small pieces (16,000 values a second)
class Mic extends AudioWorkletProcessor { process(i) { if (i[0][0]) this.port.postMessage(i[0][0].slice(0)); return true; } }
registerProcessor('mic', Mic);
