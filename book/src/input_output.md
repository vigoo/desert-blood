# Binary input/output

`desert-blood` separates owned cursor/buffer state from borrowed byte slices (`[u8]`), following Blood's zero-copy view model.

## `SerializationContext`

`desert.SerializationContext` owns an output `std.bytes.Bytes` buffer, lazy `SessionState` (for string deduplication and reference tracking), and `Options`.

- **Direct writes:** Fixed-width and varint methods (`write_u8`, `write_u16`, `write_u32`, `write_u64`, `write_i8`–`write_i64`, `write_f32`, `write_f64`, `write_var_u32`, `write_var_i32`, `write_bytes`) write directly to `ctx.buf` with zero virtual dispatch.
- **Reusing a context in hot loops:** Create a context once with `SerializationContext.with_capacity(cap, Options.default())` and call `desert.serialize_into(value, mut ctx)` — this resets the buffer and session state without re-allocating capacity:

```blood
let ctx = desert.SerializationContext.with_capacity(256, desert.Options.default())
for item in items {
    desert.serialize_into(item, mut ctx)?
    let wire: [u8] = ctx.view_of()
    // transmit or persist `wire` without allocating a fresh Vec<u8>
}
```

- **Zero-allocation size estimation:** `desert.serialized_size(value)` runs serialization in `size_only` mode, counting exact wire bytes without allocating an output buffer:

```blood
let byte_len: u64 = desert.serialized_size(value)?
```

## `DeserializationContext` & `BinaryInput`

`desert.DeserializationContext` wraps a `BinaryInput` cursor (`pos`, `limit`, and a lazy `region_stack` for evolved chunks) plus `SessionState` and `Options`.

Because the input slice `bytes: [u8]` is passed separately on each read, `DeserializationContext` can be reused across buffers via `ctx.reset(next_bytes.len())` with zero allocations.

## Variable-length integers

- **`var_u32`:** Base-128 LEB128 encoding (1–5 bytes, LSB 7 bits first, bit 7 = continuation bit). Used for constructor IDs, byte-block lengths, compressed lengths, and Unicode scalar values.
- **`var_i32`:** ZigZag-mapped signed 32-bit integer (`(v << 1) ^ (v >> 31)`), encoded as `var_u32`. Used for string lengths, collection counts (with `-1` signaling unknown-size streams), and evolution header opcodes.

{{#desert-bytes io_var_u32}}

{{#desert-bytes io_var_i32}}

## Compression (DEFLATE)

Wrap any `BinaryCodec` value in `desert.Compressed<T>` or call `desert.write_compressed` / `desert.read_compressed` directly. The wire format is `var_u32(uncompressed_len)` + `var_u32(compressed_len)` + raw DEFLATE bytes (using `std.compress.deflate`).

{{#desert-bytes io_compressed}}

## Unknown-size streaming collections

When the element count is not known up front, `desert.write_unknown_size` writes `var_i32(-1)`, then `0x01` + element for each item, terminated by `0x00`. Every collection deserializer (`Vec<T>`, `Set<T>`, `Map<K, V>`) transparently accepts both known-size and unknown-size wire formats.

{{#desert-bytes io_iterable_unknown}}
