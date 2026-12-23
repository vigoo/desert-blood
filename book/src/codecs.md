# Codecs and derivation

`desert` centers on a single trait:

```blood
pub trait BinaryCodec {
    fn serialize(x: Self, mut ctx: SerializationContext) fails { Error }
    fn deserialize(bytes: [u8], mut ctx: DeserializationContext) -> Self from {} fails { Error }
}
```

## Primitives

Fixed-width numeric types (`i8`–`i64`, `u8`–`u64`, `f32`, `f64`) are written in **big-endian** byte order. `bool` is `0x00` / `0x01`, `()` writes 0 bytes, `Char` writes a `var_u32` Unicode scalar value (or big-endian `u16` under `Options.scala_compatible()`), and `str` writes `var_i32(utf8_byte_len)` followed by raw UTF-8 bytes.

{{#desert-bytes primitive_i32}}

{{#desert-bytes primitive_u16}}

{{#desert-bytes primitive_bool}}

{{#desert-bytes primitive_char}}

{{#desert-bytes primitive_string}}

## `Option` and `Result`

`Option<T>` writes `0x00` for `.None` and `0x01` followed by the payload for `.Some`. `Result<T, E>` writes `0x00` + error for `.Err` (Left) and `0x01` + value for `.Ok` (Right).

{{#desert-bytes option_some}}

{{#desert-bytes option_none}}

{{#desert-bytes result_ok}}

{{#desert-bytes result_err}}

## Bytes, collections, and tuples

- **`std.bytes.Bytes`** uses desert's dedicated byte-block format: `var_u32(length)` followed by raw bytes.
- **`Vec<T>`**, **`Set<T>`**, **`Map<K, V>`**, **`std.OrderedMap<K, V>`**, and **`NonEmptyVec<T>`** use the generic collection format: `var_i32(length)` followed by elements (or `var_i32(-1)` for unknown-size streams). Map entries are encoded as 2-tuples (`0x00` version byte + key + value).
- **Tuples of arity 2 through 12** are prefixed with a `0x00` version byte, making them wire-compatible with version-0 structs of the same field types.

{{#desert-bytes bytes_block}}

{{#desert-bytes collection_vec_i32}}

{{#desert-bytes tuple_pair}}

## Deriving codecs with `@derive(desert.BinaryCodec)`

Apply `@derive(desert.BinaryCodec)` to any struct or enum (including generic types) whose fields implement `desert.BinaryCodec`. The compile-time deriver precomputes every field's chunk index, packed `FieldPosition` byte, and evolution header sequence — producing zero-`Map` code at runtime.

{{#desert-bytes derived_struct}}

{{#desert-bytes derived_enum}}

### Derive attributes

Customize derivation with `@desert.BinaryCodec(...)` on types, variants, or fields:

| Attribute | Target | Effect |
|---|---|---|
| `evolution: "..."` | struct, variant | Chronological evolution steps (`added`, `made_optional`, `removed`, `made_transient`) |
| `transparent` | 1-field struct, 0/1-field variant | Omit the ADT version byte wrapper |
| `sorted_constructors` | enum | Assign constructor IDs in lexicographical variant-name order |
| `transient` | field, variant | Skip field on wire (reconstruct from default) or reject variant on serialize |
| `default` | field | Use `std.Default.default()` when a field is missing or transient |

## Deduplicated strings

Wrap repeated strings in `desert.DeduplicatedString` to store each distinct string once per serialization session and emit compact negative `var_i32(-id)` back-references on subsequent occurrences:

{{#desert-bytes string_dedup}}

## Standard & first-party codecs

`desert-blood` provides built-in `BinaryCodec` implementations for:

- `std.Uuid` (16 big-endian bytes)
- `std.url.Url` (UTF-8 href string)
- `std.time.Timestamp`, `std.time.Date`, `std.time.Time`, `std.time.DateTime`, `std.time.Duration`
- `std.json.Value` (UTF-8 JSON byte block by default, or compact typed binary tree when `options.json_binary` is `true`)
- `decimal.Decimal` (decimal string by default, or binary big-endian representation when `options.bigdecimal_binary` is `true`)
- `bitmap.Dense` (byte-block encoded dense bitmap)
- `desert.MacAddress` (6 raw octets)
- `desert.NonEmptyVec<T>` (generic collection format, validating non-empty on decode)
- `desert.Compressed<T>` (DEFLATE-compressed wrapper around any `BinaryCodec` type)

{{#desert-bytes feature_uuid}}

{{#desert-bytes feature_mac_address}}

## Writing a custom `BinaryCodec`

Implement `desert.BinaryCodec` directly when you need a custom wire layout:

```blood
@derive(Eq, Show)
struct CompactRgb {
    r: u8
    g: u8
    b: u8
}

impl desert.BinaryCodec for CompactRgb {
    fn serialize(c: CompactRgb, mut ctx: desert.SerializationContext) fails { desert.Error } {
        ctx.write_u8(c.r)
        ctx.write_u8(c.g)
        ctx.write_u8(c.b)
    }
    fn deserialize(bytes: [u8], mut ctx: desert.DeserializationContext) -> CompactRgb fails { desert.Error } {
        let r = ctx.read_u8(bytes)?
        let g = ctx.read_u8(bytes)?
        let b = ctx.read_u8(bytes)?
        CompactRgb { r, g, b }
    }
}
```
