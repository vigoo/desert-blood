# Desert — 4-Way Benchmark Comparison

Complete apples-to-apples performance comparison across all four implementations of the `desert` binary serialization format. Every benchmark below runs the identical workload across all four libraries, measured sequentially on the same machine with full optimizations enabled.

## Environment & Toolchains

- **Hardware:** AMD Ryzen 7 3800X (8C/16T), Linux
- **Rust (`desert-rust`):** `rustc 1.100.1`, `--release`, Criterion
- **Blood (`desert-blood`):** `blood 0.0.19`, `blood bench -O3`
- **MoonBit (`desert-moonbit`):** `moon 0.1.20261126`, `--target native --release`
- **Scala (`desert`):** Java 27.0.1.1 HotSpot, JMH 1.37 (`-f 1 -wi 3 -w 1s -i 5 -r 1s`)

---

## 1. Macro Benchmark: 10,000 `OplogEntry` (`Value.U8` Payload, Fresh Per-Entry Call)

Each iteration serializes or deserializes 10,000 `OplogEntry` values (8-case ADT with 22-case recursive `Value` enum where `ExportedFunctionInvoked.request` and `ExportedFunctionCompleted.response` contain `payload_size` `Value.U8` elements). Every entry allocates a fresh serializer/deserializer context.

| Workload (10,000 entries) | Rust (`--release`) | Blood (`-O3`) | MoonBit (`native --release`) | Scala (`JVM 27`, Shapeless) |
|---|---:|---:|---:|---:|
| **Serialize 16 B** | **1.013 ms** | 1.408 ms | 2.644 ms | 22.05 ms |
| **Deserialize 16 B** | **1.661 ms** | 1.996 ms | 2.729 ms | 20.65 ms |
| **Serialize 256 B** | **5.425 ms** | 8.210 ms | 14.697 ms | 257.16 ms |
| **Deserialize 256 B** | **10.132 ms** | 15.440 ms | 14.574 ms | 249.53 ms |
| **Serialize 1024 B** | **19.363 ms** | 26.483 ms | 42.113 ms | 1095.53 ms |
| **Deserialize 1024 B** | **38.161 ms** | 54.479 ms | 40.098 ms | 1035.82 ms |

*(For reference, `bincode 2` on the same Rust benchmark runs at 1.309 / 6.369 / 22.997 ms for serialize and 2.425 / 14.231 / 47.557 ms for deserialize.)*

---

## 2. Golden Dataset (`dataset1.bin`, 242,540 Bytes)

Full evolved-record payload containing primitives, UUID, nested `Throwable` (32 stack frames), evolved sum types with transient fields/constructors, maps, sets, and a 30,000-element `i64` array.

| Operation | Rust (`--release`) | Blood (`-O3`) | MoonBit (`native --release`) | Scala (`JVM 27`) |
|---|---:|---:|---:|---:|
| **Serialize** | **34.51 µs** | 87.92 µs | 195.53 µs | 164.88 µs |
| **Deserialize** | 34.08 µs | **31.84 µs** | 117.44 µs | 147.07 µs |

---

## 3. Microbenchmarks (Primitives, Collections, Strings, Compression, Evolution)

| Scenario | Rust (`--release`) | Blood (`-O3`) | MoonBit (`native --release`) | Scala (`JVM 27`) |
|---|---:|---:|---:|---:|
| **Serialize `i32`** (fresh) | 19.59 ns | 31.50 ns | 107.60 ns | **18.00 ns** |
| **Deserialize `i32`** (fresh) | **0.99 ns** | 9.55 ns | 46.12 ns | 7.00 ns |
| **Serialize `String` (43 B)** | **33.07 ns** | 41.54 ns | 206.21 ns | 40.00 ns |
| **Deserialize `String` (43 B)** | **26.15 ns** | 29.97 ns | 313.88 ns | 28.00 ns |
| **Roundtrip `Option<i32>` (`Some(42)`)** | **31.23 ns** | 46.37 ns | 154.08 ns | 53.00 ns |
| **Roundtrip `Vec/Array<i32>` × 1,000** | **1.02 µs** | 3.57 µs | 7.57 µs | 3.62 µs |
| **Roundtrip `Vec/Array<i32>` × 10,000** | **9.87 µs** | 34.49 µs | 73.02 µs | 38.37 µs |
| **Roundtrip `Vec/Array<String>` × 100** | 5.36 µs | **2.17 µs** | 19.26 µs | 5.51 µs |
| **Roundtrip `Map<String, i32>` × 100** | 9.90 µs | **6.25 µs** | 19.02 µs | 19.14 µs |
| **Roundtrip `Bytes` (4 KB)** | **214.4 ns** | 253.1 ns | 473.3 ns | 1.26 µs |
| **Roundtrip `Bytes` (64 KB)** | **2.22 µs** | 2.33 µs | 5.41 µs | 20.45 µs |
| **Roundtrip compressed (4 KB, DEFLATE)** | 20.37 µs | 18.78 µs | 173.24 µs | **9.99 µs** |
| **Roundtrip evolved V1 record** | 552.6 ns | **520.0 ns** | 2.06 µs | 1.23 µs |
| **Roundtrip `DeduplicatedString` × 100** | 6.87 µs | 6.40 µs | 9.51 µs | **3.23 µs** |
