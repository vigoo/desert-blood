# desert-blood

A fast, compact, schema-evolving binary serialization library for [Blood](https://github.com/anomalyco/blood), implementing the `desert` wire format with bidirectional backward/forward compatibility.

## Features

- **Compile-time `@derive(desert.BinaryCodec)`** via `std.meta` — generates zero-`Map`, precomputed chunk layouts for structs, enums, and generic types.
- **Bidirectional schema evolution** — add fields, make fields optional, remove fields, or mark fields/constructors transient while maintaining wire compatibility between old and new readers/writers.
- **Zero capabilities (`caps: []`)** — pure library code with no ambient I/O, network, or filesystem requirements.
- **Rich built-in & ecosystem codecs:**
  - Primitives (`bool`, `i8`–`i64`, `u8`–`u64`, `f32`, `f64`, `()`, `Char`, `str`)
  - Collections (`Option<T>`, `Result<T, E>`, `Vec<T>`, `std.bytes.Bytes`, `Map<K, V>`, `std.OrderedMap<K, V>`, `Set<T>`, `Box<T>`, `NonEmptyVec<T>`, tuples of arity 2–12)
  - Session features: `DeduplicatedString`, reference tracking, `Compressed<T>` (DEFLATE via `std.compress.deflate`)
  - Standard & first-party types: `std.Uuid`, `std.url.Url`, `std.Json` (text & binary modes), `std.time.*` (`Timestamp`, `Date`, `Time`, `DateTime`, `Duration`), `decimal.Decimal` (text & binary modes), `bitmap.Dense`, `MacAddress`
- **Dynamic polymorphism via `TypeRegistry`** — integrated with Blood's `service` / `layer` effect system.
- **High performance** — single-branch direct buffer writes, buffer-swapping evolved chunks, fused enum headers, and reusable `SerializationContext` / `DeserializationContext` for zero-allocation hot loops. See [BENCHMARKS.md](BENCHMARKS.md) for the 4-way comparison across Rust, Blood, MoonBit, and Scala.

## Installation

Add `desert-blood` to your Blood package:

```sh
blood pkg add github:vigoo/desert-blood@v0.1.0
```

Or in `package.blood`:

```blood
Package {
    name: "my_app"
    deps: [
        Dep {
            name: "desert"
            source: .Git { url: "https://github.com/vigoo/desert-blood", tag: "v0.1.0" }
        }
    ]
}
```

## Quick Start

```blood
use desert

@derive(Eq, Show, desert.BinaryCodec)
struct User {
    id: u64
    name: str
    email: Option<str>
}

@derive(Eq, Show, desert.BinaryCodec)
@desert.BinaryCodec(sorted_constructors)
enum Event {
    UserCreated { user: User }
    UserDeleted { id: u64 }
}

pub fn roundtrip() -> Event fails { desert.Error } {
    let ev = Event.UserCreated {
        user: User { id: 42u64, name: "Ada", email: .Some("ada@example.com") },
    }
    let bytes = desert.serialize(ev)?
    desert.deserialize<Event>(bytes.view_of())?
}
```

## Schema Evolution

Declare evolution steps chronologically in `@desert.BinaryCodec(evolution: "...")`. Old readers can read new payloads and new readers can read old payloads:

```blood
@derive(Eq, Show, desert.BinaryCodec)
@desert.BinaryCodec(evolution: "added(theme), made_optional(nickname), removed(legacy_code)")
struct Profile {
    id: u64
    nickname: Option<str>
    theme: str = "system"
    @desert.BinaryCodec(transient, default)
    cached_hash: u64
}
```

Supported `@desert.BinaryCodec(...)` attributes:
- `evolution: "..."` — comma-separated chronological steps: `added(field)`, `made_optional(field)`, `removed(field)`, `made_transient(field)`
- `transparent` — serialize a single-field struct or 0/1-field enum variant without an ADT wrapper byte
- `sorted_constructors` — assign enum constructor IDs in lexicographical variant-name order
- `transient` — omit a field on the wire (reconstructed from default) or reject a variant on serialization
- `default` — use `std.Default.default()` for missing added/transient fields (or supply a literal field default `field: T = value`)

## Reusable Contexts & Size Estimation

For hot loops, reuse a `SerializationContext` or `DeserializationContext` to avoid per-call allocations:

```blood
let ctx = desert.SerializationContext.with_capacity(256, desert.Options.default())
desert.serialize_into(value, mut ctx)?
let wire: [u8] = ctx.view_of()

// Compute exact wire size without allocating an output buffer:
let n: u64 = desert.serialized_size(value)?
```

## Development

```sh
blood check    # Typecheck & ownership check
blood test     # Run all 46 unit, golden, adversarial, and property tests
blood lint     # Soundness and style lints
blood bench    # Run the 24-benchmark -O3 suite
```

Explore the full API locally with `blood map 'desert.*' --docs`.
