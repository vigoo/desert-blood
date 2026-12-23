# Type registry

When serializing open or polymorphic payloads whose concrete type is only known at runtime, `desert-blood` provides `desert.TypeRegistry` — integrated directly with Blood's `service` / `layer` effect system.

## Registering types

Build a `TypeRegistry` and register each concrete type in a deterministic order (each registration assigns a monotonically increasing 1-based `u32` type ID). Use `skip_deprecated_id()` to reserve IDs for retired types without shifting subsequent IDs:

```blood
let reg = desert.TypeRegistry.new()
let id_a = reg.register<MyMessageA>("MyMessageA")
reg.skip_deprecated_id() // reserves ID 2 for a removed type
let id_b = reg.register<MyMessageB>("MyMessageB")
```

## Polymorphic wire format

A registered value is encoded as:

1. `var_u32(type_id)` (1-based registered type ID)
2. The concrete type's serialized payload

## Using `TypeRegistry` as a Blood effect service

`desert` exposes `TypeRegistryService` so callers can declare `needs { desert.TypeRegistryService }` and supply the registry via `provide { ... }` without threading it manually through every function signature:

```blood
pub fn send_unknown(
    type_id: u32,
    payload: [u8],
) -> Vec<u8> needs { desert.TypeRegistryService } fails { desert.Error } {
    // Look up registered type metadata or encode/decode via the provided service
    ...
}
```

Unknown type IDs fail cleanly with `Error.DeserializationFailure` rather than panicking.
