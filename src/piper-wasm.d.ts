declare module '@diffusionstudio/piper-wasm' {
  interface PhonemizerOptions {
    print: (line: string) => void;
    printErr: (line: string) => void;
    locateFile: (file: string) => string;
    getPreloadedPackage: () => ArrayBuffer;
    wasmBinary: ArrayBuffer;
  }
  export default function createPhonemizer(options: PhonemizerOptions): Promise<{
    callMain(args: string[]): void;
  }>;
}
