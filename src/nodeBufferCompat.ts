import buffer from "node:buffer";

/* Node 26 removed buffer.SlowBuffer, but firebase-admin signs its tokens with
   jsonwebtoken, whose buffer-equal-constant-time dependency reads
   SlowBuffer.prototype the moment it loads. Without this the location route
   crashes on import. Buffer is what SlowBuffer pointed at for years. */
const mutableBuffer = buffer as typeof buffer & { SlowBuffer?: unknown };
if (!mutableBuffer.SlowBuffer) {
  mutableBuffer.SlowBuffer = buffer.Buffer;
}
