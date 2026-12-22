// swift-tools-version:5.9

import PackageDescription

let package = Package(
    name: "tauri-plugin-onebillion",
    platforms: [.iOS(.v14)],
    products: [.library(name: "tauri-plugin-onebillion", type: .static, targets: ["tauri-plugin-onebillion"])],
    dependencies: [
        .package(name: "Tauri", path: "../.tauri/tauri-api"),
        .package(url: "https://github.com/clowk-in/1billion-swift", branch: "main"),
    ],
    targets: [
        .target(
            name: "tauri-plugin-onebillion",
            dependencies: [
                .byName(name: "Tauri"),
                .product(name: "OneBillionPush", package: "1billion-swift"),
            ],
            path: "Sources"
        ),
    ]
)
