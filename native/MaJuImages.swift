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
    guard #available(iOS 17.0, *) else { reject("IOS", "Offline-Bilder benötigen iOS 17 oder neuer.", nil); return }
    guard begin() else { reject("BUSY", "Bildengine beschäftigt.", nil); return }
    queue.async {
      defer { self.end() }
      do {
        guard self.valid(self.model) else { throw NSError(domain: "MaJu", code: 6, userInfo: [NSLocalizedDescriptionKey: "Bildmodell zuerst herunterladen."]) }
        self.progress("Core ML laden · erster Start kann länger dauern …")
        let config = MLModelConfiguration(); config.computeUnits = .cpuAndNeuralEngine
        let pipeline = try StableDiffusionPipeline(resourcesAt: self.model, controlNet: [], configuration: config, disableSafety: true, reduceMemory: true)
        defer { pipeline.unloadResources() }
        try self.check()
        var options = StableDiffusionPipeline.Configuration(prompt: prompt)
        options.negativePrompt = negative; options.stepCount = min(60, max(10, steps.intValue)); options.imageCount = 1
        options.seed = UInt32(seed) ?? UInt32.random(in: 0...UInt32.max); options.guidanceScale = min(12, max(1, guidance.floatValue))
        options.disableSafety = true; options.schedulerType = .dpmSolverMultistepScheduler
        let images = try pipeline.generateImages(configuration: options) { info in
          self.progress("Bild entsteht · Schritt \(info.step + 1)/\(info.stepCount)")
          return !self.stopped()
        }
        try self.check()
        guard let first = images.first, let image = first, let png = UIImage(cgImage: image).pngData() else { throw NSError(domain: "MaJu", code: 7, userInfo: [NSLocalizedDescriptionKey: "Kein Bild erzeugt."]) }
        // Never persist generated images. Return only a memory-backed PNG preview.
        resolve("data:image/png;base64," + png.base64EncodedString())
      } catch { reject("GENERATE", error.localizedDescription, error) }
    }
  }
  @objc(shareImage:resolver:rejecter:) func shareImage(_ dataURI: String, resolver resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    let prefix = "data:image/png;base64,"
    guard dataURI.hasPrefix(prefix), let data = Data(base64Encoded: String(dataURI.dropFirst(prefix.count))), let image = UIImage(data: data) else { reject("SHARE", "Kein gültiges Bild im Arbeitsspeicher.", nil); return }
    // Explicit user action only. Share UIImage directly, without creating an app-side file.
    DispatchQueue.main.async {
      guard let scene = UIApplication.shared.connectedScenes.first(where: { $0.activationState == .foregroundActive }) as? UIWindowScene,
            var presenter = scene.windows.first(where: { $0.isKeyWindow })?.rootViewController else { reject("SHARE", "Teilen ist gerade nicht verfügbar.", nil); return }
      while let presented = presenter.presentedViewController { presenter = presented }
      let activity = UIActivityViewController(activityItems: [image], applicationActivities: nil)
      activity.popoverPresentationController?.sourceView = presenter.view
      activity.popoverPresentationController?.sourceRect = CGRect(x: presenter.view.bounds.midX, y: presenter.view.bounds.midY, width: 1, height: 1)
      activity.completionWithItemsHandler = { _, completed, _, error in
        if let error = error { reject("SHARE", error.localizedDescription, error) } else { resolve(completed) }
      }
      presenter.present(activity, animated: true)
    }
  }
  @objc(remove:rejecter:) func remove(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    guard begin() else { reject("BUSY", "Bildengine beschäftigt.", nil); return }
    queue.async { defer { self.end() }; do { if FileManager.default.fileExists(atPath: self.model.path) { try FileManager.default.removeItem(at: self.model) }; resolve(true) } catch { reject("REMOVE", error.localizedDescription, error) } }
  }
}
