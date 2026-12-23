# Data model evolution

`desert`'s defining feature is **bidirectional schema evolution**: you can evolve your structs and enums over time while preserving wire compatibility between older and newer versions of your application.

## How chunked evolution works

- A **version-0** record (no evolution steps) starts with a single `0x00` version byte followed directly by its serialized fields — zero overhead beyond 1 byte.
- An **evolved** record with `V` evolution steps starts with `u8(V)`, followed by `V + 1` header entries describing each step (chunk byte sizes, optionality transitions, and removed field names), followed by each generation's chunk bytes in order.
- Older readers read the chunks they know about and skip newer chunks using the recorded byte sizes. Newer readers fill missing fields from defaults and upgrade non-optional fields that were later made optional.

## Evolution operations

Declare evolution steps chronologically in `@desert.BinaryCodec(evolution: "...")` (never reorder or delete past steps):

| Step | Syntax | Meaning |
|---|---|---|
| Add a field | `added(field_name)` | Field was added in this version; stored in its own generation chunk. Provide a default (`field: T = value` or `@desert.BinaryCodec(default)`). |
| Make optional | `made_optional(field_name)` | Non-optional field `T` became `Option<T>`. New readers wrap old values in `.Some(v)`; old readers unwrap `.Some(v)` and fail with `NonOptionalFieldSerializedAsNone` if `.None`. |
| Remove a field | `removed(field_name)` | Field was removed from the struct. New readers skip its data in old payloads; old readers fail with `FieldRemovedInSerializedVersion`. |
| Make transient | `made_transient(field_name)` | Field became `@desert.BinaryCodec(transient)` (not serialized on wire, reconstructed from default). |

## Walkthrough: `PointV1` → `PointV2` → `PointV3` → `PointV4`

### Version 0: initial struct

```blood
@derive(Eq, Show, desert.BinaryCodec)
struct PointV1 {
    x: i32
    y: i32
}
```

{{#desert-bytes evolution_point_v1}}

### Version 1: adding a field (`added(label)`)

Notice that `label` can be placed anywhere in the struct definition — its bytes are routed into chunk 1 while `x` and `y` remain in chunk 0:

```blood
@derive(Eq, Show, desert.BinaryCodec)
@desert.BinaryCodec(evolution: "added(label)")
struct PointV2 {
    x: i32
    label: str = "origin"
    y: i32
}
```

{{#desert-bytes evolution_point_v2}}

- `PointV2` reading `PointV1` bytes → `label` gets `"origin"`.
- `PointV1` reading `PointV2` bytes → reads chunk 0 (`x`, `y`) and skips chunk 1.

### Version 2: making a field optional (`made_optional(label)`)

```blood
@derive(Eq, Show, desert.BinaryCodec)
@desert.BinaryCodec(evolution: "added(label), made_optional(label)")
struct PointV3 {
    x: i32
    @desert.BinaryCodec(default)
    label: Option<str>
    y: i32
}
```

{{#desert-bytes evolution_point_v3}}

- `PointV3` reading `PointV2` bytes → wraps `"hi"` into `.Some("hi")`.
- `PointV2` reading `PointV3` bytes → unwraps `.Some("hi")` into `"hi"` (or fails with `NonOptionalFieldSerializedAsNone` if `.None`).

### Version 3: removing a field (`removed(label)`)

```blood
@derive(Eq, Show, desert.BinaryCodec)
@desert.BinaryCodec(evolution: "added(label), made_optional(label), removed(label)")
struct PointV4 {
    x: i32
    y: i32
}
```

{{#desert-bytes evolution_point_v4}}

- `PointV4` reading `PointV1`/`PointV2`/`PointV3` bytes → cleanly skips chunk 1 and decodes `x` and `y`.
- `PointV3` reading `PointV4` bytes → sees `FieldRemoved("label")` and sets optional `label` to `.None`.
- `PointV2` reading `PointV4` bytes → fails cleanly with `Error.FieldRemovedInSerializedVersion`.

## Enum evolution

- **Adding new variants:** Append new variants at the end (when not using `sorted_constructors`) so existing constructor IDs remain stable.
- **Transient variants:** Annotate a variant with `@desert.BinaryCodec(transient)` to exclude it from constructor ID numbering and reject it on serialization with `Error.SerializingTransientConstructor`.
- **Per-variant evolution:** Each enum variant can carry its own `@desert.BinaryCodec(evolution: "...")` attribute independently of sibling variants.
- **Transparent structs/variants:** Annotate a single-field struct or 0/1-field variant with `@desert.BinaryCodec(transparent)` to omit its ADT version byte wrapper.
