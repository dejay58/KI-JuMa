import Foundation
import React
import CoreML
import CryptoKit
import UIKit
import StableDiffusion
import ZIPFoundation

@objc(MaJuImages)
class MaJuImages: RCTEventEmitter {
  private let queue = DispatchQueue(label: "maju.images", qos: .userInitiated)
  private let mutex = NSLock()
  private var cancelled = false
  private var working = false
  private var listening = false
  private let expectedHash = "f39611acf39178af4f13e5c29205f80a48dc92d8a78c63fcbc0bad203d6fc87e"
  override static func requiresMainQueueSetup() -> Bool { false }
  override func supportedEvents() -> [String]! { ["MaJuImageProgress"] }
  override func startObserving() { listening = true }
  override func stopObserving() { listening = false }
  private func progress(_ text: String) { DispatchQueue.main.async { if self.listening { self.sendEvent(withName: "MaJuImageProgress", body: text) } } }
  private var root: URL { FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("MaJuImages", isDirectory: true) }
  private var model: URL { root.appendingPathComponent("model-realisticvision-5-1", isDirectory: true) }

  private var xlModel: URL { root.appendingPathComponent("model-realvisxl-5", isDirectory: true) }
  private let xlFiles: [(String, UInt64, String)] = [
    ("TextEncoder.mlmodelc/analytics/coremldata.bin", 243, "a9b71e070bef189983d5aac5e6ec3c7f73433c99106c658c1dfa7e10d86f73a8"),
    ("TextEncoder.mlmodelc/coremldata.bin", 946, "377286a08ba178e82b95ba6d413294f091972b2b30b90feaee1ff19f4eef891e"),
    ("TextEncoder.mlmodelc/metadata.json", 2987, "71947f92a651abd452ee928bbb713cfeb28cec7ca8d0aa62da2cd4773e6848d6"),
    ("TextEncoder.mlmodelc/model.mil", 185770, "543b1e1d9d631dbd7ad1251bf0fd1b551fa05bbfe349ba3539cc68572f83f4ae"),
    ("TextEncoder.mlmodelc/weights/weight.bin", 139910080, "d72dbcc8cf81bc84087b184760347a278e42ebfb34407c5fccf76f16f6555a58"),
    ("TextEncoder2.mlmodelc/analytics/coremldata.bin", 243, "f2f71821b9e38d73b9d78747e625d6a11eaccfdcfe9fb053448c5c53bc381a98"),
    ("TextEncoder2.mlmodelc/coremldata.bin", 946, "8bb3e95b1be76d42b7daf0e2ad7bd2dd8b3448504b721b5ce1a2b3cc03d18c25"),
    ("TextEncoder2.mlmodelc/metadata.json", 2994, "5072c8f4b07ec816061ed89f706759a21163e5e173c92999781c14113e44dffe"),
    ("TextEncoder2.mlmodelc/model.mil", 482215, "e0dcf639bd81236636a3baec0dcbf7c5a39995c8ababa61a42b583ea320e9ba4"),
    ("TextEncoder2.mlmodelc/weights/weight.bin", 600794240, "0719c08619734c4c415123ceb6444df791a178a2736988d2140e0610e84fedb5"),
    ("UnetChunk1.mlmodelc/analytics/coremldata.bin", 243, "78e390b601ff2d0fe446fe9972d1e5fcea2dbda0193e1e73072086bc9bfcd647"),
    ("UnetChunk1.mlmodelc/coremldata.bin", 661, "60ef589e4173bf7b44ef0041dc5f4bb015b605ba1b50caab1fb7382a8dea6240"),
    ("UnetChunk1.mlmodelc/metadata.json", 6497, "8661f97d7e5c181ed36736e28c444e52ab0cfdf02c143ec40c476aef903a7a8f"),
    ("UnetChunk1.mlmodelc/model.mil", 5232320, "377c48cf693fd345dd45bc824edf7d7314dffd90ed09c1c84703b4b520d49314"),
    ("UnetChunk1.mlmodelc/weights/weight.bin", 968067264, "d39fa9102ea0a48a3fafe5775adfec68f55b7342b9e166eb740415c7cea2bc87"),
    ("UnetChunk2.mlmodelc/analytics/coremldata.bin", 243, "8eb8b66e9d15943f36802088155fca3bc10b834d698710176687789252b0604b"),
    ("UnetChunk2.mlmodelc/coremldata.bin", 590, "1dc02389d7760b7d0231b9a9a59a56147df0ae272dd24001c89aeb4937934bef"),
    ("UnetChunk2.mlmodelc/metadata.json", 5594, "092b5e434323e8df6df32de6a2809822a3ee80acad248a466268287c16d326dc"),
    ("UnetChunk2.mlmodelc/model.mil", 5446154, "5ec9265d364fcc6190335ad2f94778a68d94043102410b78332b12057e464c71"),
    ("UnetChunk2.mlmodelc/weights/weight.bin", 959821632, "1c3c247b00576949243708716e2eb5605ad660f236235e53a8f734a2b1a527c9"),
    ("VAEDecoder.mlmodelc/analytics/coremldata.bin", 243, "c29ae889002047bfb0842a200b86ee46af3ceccfb5ea29d8cda9995306d33fda"),
    ("VAEDecoder.mlmodelc/coremldata.bin", 895, "c8cb1f8189f19edf1b83437685e0a3596ca30d4acad307518495b18193cf108e"),
    ("VAEDecoder.mlmodelc/metadata.json", 2706, "dc5c8c1eef8d4b005fe942c7c3be73e9dc5797773fac4c2ec753b6ebbe8fdd8e"),
    ("VAEDecoder.mlmodelc/model.mil", 194896, "80078636862f30f38c0aa2066b270032ba42f3a53c9d2960d6d1609b6053a503"),
    ("VAEDecoder.mlmodelc/weights/weight.bin", 98993280, "a08df0be795fc242c02d8af66b1f4e0daf8a0b7951a41d55bf88707125763650"),
    ("merges.txt", 524657, "f526393189112391ce6f9795d4695f704121ce452c3aad1f5335cc41337eba85"),
    ("vocab.json", 862328, "5047b556ce86ccaf6aa22b3ffccfc52d391ea4accdab9c2f2407da5b742d4363")
  ]
  private func validXL() -> Bool {
    let fm = FileManager.default
    guard fm.fileExists(atPath: xlModel.appendingPathComponent("verified-v1").path) else { return false }
    return xlFiles.allSatisfy { fm.fileExists(atPath: xlModel.appendingPathComponent($0.0).path) }
  }
  @objc(statusXL:rejecter:) func statusXL(_ resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) { resolve(validXL()) }
  @objc(installXL:resolver:rejecter:) func installXL(_ path: String, resolver resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    guard begin() else { reject("BUSY", "Bildengine beschäftigt.", nil); return }
    queue.async {
      defer { self.end() }
      let fm = FileManager.default
      let staging = URL(fileURLWithPath: path, isDirectory: true)
      do {
        try fm.createDirectory(at: self.root, withIntermediateDirectories: true)
        var resourceValues = URLResourceValues(); resourceValues.isExcludedFromBackup = true
        var rootURL = self.root; try rootURL.setResourceValues(resourceValues)
        for (index, item) in self.xlFiles.enumerated() {
          try self.check()
          self.progress("XL prüfen · Datei \(index + 1)/\(self.xlFiles.count)")
          let url = staging.appendingPathComponent(item.0)
          let attrs = try fm.attributesOfItem(atPath: url.path)
          guard (attrs[.size] as? NSNumber)?.uint64Value == item.1, attrs[.type] as? FileAttributeType == .typeRegular else { throw NSError(domain: "MaJu", code: 20, userInfo: [NSLocalizedDescriptionKey: "XL-Datei fehlt oder ungültig: " + item.0]) }
          let input = try FileHandle(forReadingFrom: url)
          var hash = SHA256()
          do { while let data = try input.read(upToCount: 4 * 1024 * 1024), !data.isEmpty { try self.check(); hash.update(data: data) }; try input.close() }
          catch { try? input.close(); throw error }
          guard hash.finalize().map({ String(format: "%02x", $0) }).joined() == item.2 else { throw NSError(domain: "MaJu", code: 21, userInfo: [NSLocalizedDescriptionKey: "XL-Prüfsumme falsch: " + item.0]) }
        }
        try self.check()
        // Model-specific directory: never remove the retained fast model or generated images.
        if fm.fileExists(atPath: self.xlModel.path) { try fm.removeItem(at: self.xlModel) }
        try fm.moveItem(at: staging, to: self.xlModel)
        try Data("verified".utf8).write(to: self.xlModel.appendingPathComponent("verified-v1"), options: .atomic)
        resolve(true)
      } catch { reject("XL_INSTALL", error.localizedDescription, error) }
    }
  }
  @objc(removeXL:rejecter:) func removeXL(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    guard begin() else { reject("BUSY", "Bildengine beschäftigt.", nil); return }
    queue.async { defer { self.end() }; do { if FileManager.default.fileExists(atPath: self.xlModel.path) { try FileManager.default.removeItem(at: self.xlModel) }; resolve(true) } catch { reject("XL_REMOVE", error.localizedDescription, error) } }
  }
  private func begin() -> Bool { mutex.lock(); defer { mutex.unlock() }; if working { return false }; working = true; cancelled = false; return true }
  private func end() { mutex.lock(); working = false; mutex.unlock() }
  private func stopped() -> Bool { mutex.lock(); defer { mutex.unlock() }; return cancelled }
  private func check() throws { if stopped() { throw NSError(domain: "MaJu", code: 1, userInfo: [NSLocalizedDescriptionKey: "Abgebrochen."]) } }
  @objc func cancel() { mutex.lock(); cancelled = true; mutex.unlock() }
  private func valid(_ folder: URL) -> Bool {
    let fm = FileManager.default
    return ["TextEncoder.mlmodelc", "VAEDecoder.mlmodelc", "vocab.json", "merges.txt"].allSatisfy { fm.fileExists(atPath: folder.appendingPathComponent($0).path) } && (fm.fileExists(atPath: folder.appendingPathComponent("Unet.mlmodelc").path) || ["UnetChunk1.mlmodelc", "UnetChunk2.mlmodelc"].allSatisfy { fm.fileExists(atPath: folder.appendingPathComponent($0).path) })
  }
  @objc(status:rejecter:) func status(_ resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) { resolve(valid(model)) }
  @objc(install:resolver:rejecter:) func install(_ path: String, resolver resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    guard begin() else { reject("BUSY", "Bildengine beschäftigt.", nil); return }
    queue.async {
      defer { self.end() }
      let fm = FileManager.default
      let staging = self.root.appendingPathComponent("install-" + UUID().uuidString, isDirectory: true)
      defer { try? fm.removeItem(at: staging) }
      do {
        try fm.createDirectory(at: self.root, withIntermediateDirectories: true)
        var excluded = URLResourceValues(); excluded.isExcludedFromBackup = true
        var base = self.root; try base.setResourceValues(excluded)
        self.progress("SHA-256 des Bildmodells prüfen …")
        let file = try FileHandle(forReadingFrom: URL(fileURLWithPath: path))
        defer { try? file.close() }
        var hasher = SHA256()
        while let chunk = try file.read(upToCount: 4 * 1024 * 1024), !chunk.isEmpty { try self.check(); hasher.update(data: chunk) }
        guard hasher.finalize().map({ String(format: "%02x", $0) }).joined() == self.expectedHash else { throw NSError(domain: "MaJu", code: 2, userInfo: [NSLocalizedDescriptionKey: "Modell-Prüfsumme stimmt nicht."]) }
        self.progress("Geprüftes Bildmodell entpacken …")
        let archive = try Archive(url: URL(fileURLWithPath: path), accessMode: .read)
        try fm.createDirectory(at: staging, withIntermediateDirectories: true)
        var total: UInt64 = 0
        for entry in archive {
          try self.check()
          let components = entry.path.split(separator: "/", omittingEmptySubsequences: false)
          guard !entry.path.hasPrefix("/"), !components.contains(".."), !entry.path.contains("\\"), entry.type != .symlink else { throw NSError(domain: "MaJu", code: 3, userInfo: [NSLocalizedDescriptionKey: "Unsicheres Modellarchiv."]) }
          total += entry.uncompressedSize
          guard total < 6_000_000_000 else { throw NSError(domain: "MaJu", code: 4, userInfo: [NSLocalizedDescriptionKey: "Modellarchiv zu groß."]) }
          _ = try archive.extract(entry, to: staging.appendingPathComponent(entry.path))
        }
        var candidates = [staging]
        if let walker = fm.enumerator(at: staging, includingPropertiesForKeys: [.isDirectoryKey]) { for case let url as URL in walker where url.lastPathComponent == "vocab.json" { candidates.append(url.deletingLastPathComponent()) } }
        guard let folder = candidates.first(where: { self.valid($0) }) else { throw NSError(domain: "MaJu", code: 5, userInfo: [NSLocalizedDescriptionKey: "Core-ML-Modelldateien fehlen im Archiv."]) }
        try self.check()
        if fm.fileExists(atPath: self.model.path) { try fm.removeItem(at: self.model) }
        try fm.moveItem(at: folder, to: self.model)
        // Retire only the previous generic image-model directory after the replacement succeeds.
        let retired = self.root.appendingPathComponent("model", isDirectory: true)
        if fm.fileExists(atPath: retired.path) { try? fm.removeItem(at: retired) }
        try fm.setAttributes([.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication], ofItemAtPath: self.root.path)
        resolve(true)
      } catch { reject("INSTALL", error.localizedDescription, error) }
    }
  }
  @objc(generate:negative:steps:guidance:seed:resolver:rejecter:) func generate(_ prompt: String, negative: String, steps: NSNumber, guidance: NSNumber, seed: String, resolver resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    runGeneration(prompt, negative: negative, steps: steps, guidance: guidance, seed: seed, xl: false, resolve: resolve, reject: reject)
  }
  @objc(generateXL:negative:steps:guidance:seed:resolver:rejecter:) func generateXL(_ prompt: String, negative: String, steps: NSNumber, guidance: NSNumber, seed: String, resolver resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    runGeneration(prompt, negative: negative, steps: steps, guidance: guidance, seed: seed, xl: true, resolve: resolve, reject: reject)
  }
  private func runGeneration(_ prompt: String, negative: String, steps: NSNumber, guidance: NSNumber, seed: String, xl: Bool, resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
    guard #available(iOS 17.0, *) else { reject("IOS", "Offline-Bilder benötigen iOS 17 oder neuer.", nil); return }
    guard begin() else { reject("BUSY", "Bildengine beschäftigt.", nil); return }
    queue.async {
      defer { self.end() }
      do {
        guard (xl ? self.validXL() : self.valid(self.model)) else { throw NSError(domain: "MaJu", code: 6, userInfo: [NSLocalizedDescriptionKey: "Bildmodell zuerst herunterladen."]) }
        self.progress("Core ML laden · erster Start kann länger dauern …")
        let config = MLModelConfiguration(); config.computeUnits = .cpuAndNeuralEngine
        let pipeline: any StableDiffusionPipelineProtocol
        if xl {
          pipeline = try StableDiffusionXLPipeline(resourcesAt: self.xlModel, configuration: config, reduceMemory: true)
        } else {
          pipeline = try StableDiffusionPipeline(resourcesAt: self.model, controlNet: [], configuration: config, disableSafety: true, reduceMemory: true)
        }
        defer { pipeline.unloadResources() }
        try self.check()
        var options = StableDiffusionPipeline.Configuration(prompt: prompt)
        options.negativePrompt = negative; options.stepCount = min(60, max(10, steps.intValue)); options.imageCount = 1
        options.seed = UInt32(seed) ?? UInt32.random(in: 0...UInt32.max); options.guidanceScale = min(12, max(1, guidance.floatValue))
        options.disableSafety = true; options.schedulerType = .dpmSolverMultistepScheduler
        if xl { options.originalSize = 768; options.targetSize = 768; options.encoderScaleFactor = 0.13025; options.decoderScaleFactor = 0.13025 }
        let started = Date()
        let images = try pipeline.generateImages(configuration: options) { info in
          self.progress("\(xl ? "XL" : "Bild") entsteht · Schritt \(info.step + 1)/\(info.stepCount) · \(Int(Date().timeIntervalSince(started))) s")
          return !self.stopped()
        }
        try self.check()
        guard let first = images.first, let image = first, let png = UIImage(cgImage: image).pngData() else { throw NSError(domain: "MaJu", code: 7, userInfo: [NSLocalizedDescriptionKey: "Kein Bild erzeugt."]) }
        let output = self.root.appendingPathComponent("images", isDirectory: true)
        try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
        let url = output.appendingPathComponent(UUID().uuidString + ".png")
        try png.write(to: url, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
        resolve(url.absoluteString)
      } catch { reject("GENERATE", error.localizedDescription, error) }
    }
  }
  @objc(remove:rejecter:) func remove(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    guard begin() else { reject("BUSY", "Bildengine beschäftigt.", nil); return }
    queue.async { defer { self.end() }; do { if FileManager.default.fileExists(atPath: self.model.path) { try FileManager.default.removeItem(at: self.model) }; resolve(true) } catch { reject("REMOVE", error.localizedDescription, error) } }
  }
}
