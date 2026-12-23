# Getting started

`desert-blood` is a fast, compact binary serialization library for Blood with first-class support for **backward- and forward-compatible data model evolution**.

Unlike schema-first formats (Protobuf, Avro, FlatBuffers), `desert` derives binary codecs directly from your native Blood structs and enums at compile time via `@derive(desert.BinaryCodec)` and encodes evolution history inline so old readers can read new payloads and new readers can read old payloads without code generation steps or external IDL files.

## Installation

Add `desert-blood` to your Blood package:

```sh
blood pkg add github:vigoo/desert-blood@v0.1.0
```

Or declare it in `package.blood`:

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

`desert` is a pure library with zero runtime capabilities (`caps: []`).

## Quick start

Derive `desert.BinaryCodec` on your structs and enums, then call `desert.serialize` and `desert.deserialize`:

```blood
@derive(Eq, Show, desert.BinaryCodec)
struct User {
    id: u32
    name: str
    email: Option<str>
}

@derive(Eq, Show, desert.BinaryCodec)
enum Event {
    Started
    Message { text: str }
    Moved { x: i32, y: i32 }
}

pub fn roundtrip() -> User fails { desert.Error } {
    let user = User {
        id: 1u32,
        name: "Ada",
        email: .Some("ada@example.com"),
    }
    let bytes: Vec<u8> = desert.serialize(user)?
    desert.deserialize<User>(bytes.view_of())?
}
```

### Exhaustive deserialization

`desert.deserialize` decodes a single value from the beginning of a byte slice and ignores any trailing bytes. Use `desert.deserialize_exhaustive` when you want trailing bytes to fail with `Error.DeserializationFailure`:

```blood
let user = desert.deserialize_exhaustive<User>(bytes.view_of())?
```

### Customizing wire options

Pass a `desert.Options` value via `serialize_with_options` / `deserialize_with_options` to control compatibility flags:

- `Options.default()` — standard desert wire format (UTF-32 `var_u32` chars, text `Decimal`, text `Json`)
- `Options.scala_compatible()` — encodes `Char` as big-endian UTF-16 code units
- `Options.with_binary_json()` / `Options.with_binary_decimal()` — switches `std.json.Value` or `decimal.Decimal` to compact binary encodings

## What's next

- [Codecs and derivation](./codecs.md) — built-in types, `@derive(desert.BinaryCodec)` attributes, and custom codecs
- [Binary input/output](./input_output.md) — reusable contexts, zero-allocation hot loops, varints, and DEFLATE compression
- [Data model evolution](./evolution.md) — evolving structs and enums safely across versions
- [Type registry](./type_registry.md) — polymorphic serialization using Blood's `service` / `layer` effects
