import UIKit
import Capacitor
import LocalAuthentication
import HealthKit
import Security
import WatchConnectivity
import AuthenticationServices
import UserNotifications
import QuickLook
import Vision
import StoreKit

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    // The window comes from Main.storyboard, whose view controller is AppBridgeViewController (below), so there is
    // exactly one web view and it has the Face ID, Apple Health and Apple Watch plugins.
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard scene is UIWindowScene else { return }
        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}


// The app's web view, plus the plugins below. Main.storyboard uses this class.
class AppBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(BiometricVaultPlugin())
        bridge?.registerPluginInstance(HealthDataPlugin())
        bridge?.registerPluginInstance(WatchSyncPlugin())
        bridge?.registerPluginInstance(PortalSignInPlugin())
        bridge?.registerPluginInstance(NativeHttpPlugin())
        bridge?.registerPluginInstance(PortalKeyPlugin())
        bridge?.registerPluginInstance(NudgePlugin())
        bridge?.registerPluginInstance(FileExportPlugin())
        bridge?.registerPluginInstance(TextReaderPlugin())
        bridge?.registerPluginInstance(PictureFilesPlugin())
        bridge?.registerPluginInstance(ReviewPlugin())
        WatchLink.shared.start()
    }
}

// Face ID / Touch ID unlock for the record (used by src/native.js and src/vault.js).
// It keeps one random secret in the iPhone's Keychain, in an item that iOS only opens after Face ID or Touch ID
// (and that iOS deletes if the enrolled faces or fingerprints change). The secret never leaves the phone.
@objc(BiometricVaultPlugin)
public class BiometricVaultPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "BiometricVaultPlugin"
    public let jsName = "BiometricVault"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "available", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "save", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "load", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "remove", returnType: CAPPluginReturnPromise),
    ]
    private let service = "com.myrarediseasetracker.app.bio"

    @objc func available(_ call: CAPPluginCall) {
        let context = LAContext()
        var error: NSError?
        let ok = context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error)
        var type = ""
        switch context.biometryType {
        case .faceID: type = "faceID"
        case .touchID: type = "touchID"
        case LABiometryType.none: type = ""
        default: type = "biometric"
        }
        // Why it can't be used, so the app can say what to do.
        var reason = ""
        if !ok, let code = error?.code {
            switch code {
            case LAError.biometryNotEnrolled.rawValue: reason = "notEnrolled"
            case LAError.passcodeNotSet.rawValue: reason = "noPasscode"
            case LAError.biometryNotAvailable.rawValue: reason = type.isEmpty ? "none" : "denied"
            case LAError.biometryLockout.rawValue: reason = "lockout"
            default: reason = "none"
            }
        }
        call.resolve(["available": ok, "type": type, "reason": reason])
    }

    private func baseQuery(_ key: String) -> [String: Any] {
        return [kSecClass as String: kSecClassGenericPassword,
                kSecAttrService as String: service,
                kSecAttrAccount as String: key]
    }

    @objc func save(_ call: CAPPluginCall) {
        guard let key = call.getString("key"), let value = call.getString("value"),
              let data = value.data(using: .utf8) else { call.reject("Missing key or value", "failed"); return }
        var cfError: Unmanaged<CFError>?
        guard let access = SecAccessControlCreateWithFlags(nil, kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly,
                                                           .biometryCurrentSet, &cfError) else {
            call.reject("Face ID isn't set up on this iPhone", "unavailable"); return
        }
        SecItemDelete(baseQuery(key) as CFDictionary)
        var query = baseQuery(key)
        query[kSecValueData as String] = data
        query[kSecAttrAccessControl as String] = access
        let status = SecItemAdd(query as CFDictionary, nil)
        if status == errSecSuccess { call.resolve() } else { call.reject("Couldn't save (\(status))", "failed") }
    }

    @objc func load(_ call: CAPPluginCall) {
        guard let key = call.getString("key") else { call.reject("Missing key", "failed"); return }
        let prompt = call.getString("prompt") ?? ""
        DispatchQueue.global(qos: .userInitiated).async {
            let context = LAContext()
            context.localizedReason = prompt.isEmpty ? "Open your record" : prompt
            var query = self.baseQuery(key)
            query[kSecReturnData as String] = true
            query[kSecMatchLimit as String] = kSecMatchLimitOne
            query[kSecUseAuthenticationContext as String] = context
            var item: CFTypeRef?
            let status = SecItemCopyMatching(query as CFDictionary, &item)
            switch status {
            case errSecSuccess:
                if let data = item as? Data, let value = String(data: data, encoding: .utf8) {
                    call.resolve(["value": value])
                } else {
                    call.reject("Unreadable", "failed")
                }
            case errSecUserCanceled:
                call.reject("Cancelled", "cancelled")
            case errSecItemNotFound:
                call.reject("Face ID changed or was turned off", "changed")
            default:
                call.reject("Face ID didn't work (\(status))", "failed")
            }
        }
    }

    @objc func remove(_ call: CAPPluginCall) {
        guard let key = call.getString("key") else { call.resolve(); return }
        SecItemDelete(baseQuery(key) as CFDictionary)
        call.resolve()
    }
}


// Apple Health (read only), used by src/native.js when the patient chooses "Connect Apple Health".
// It reads blood pressure, resting heart rate, weight and height, one value per day, and hands them to the page,
// which adds them to the record on this phone. Nothing is written to Apple Health and nothing leaves the phone.
@objc(HealthDataPlugin)
public class HealthDataPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "HealthDataPlugin"
    public let jsName = "HealthData"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "available", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "connect", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "read", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "recordsAvailable", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "recordsConnect", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "recordsRead", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "medsAvailable", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "medsConnect", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "medsRead", returnType: CAPPluginReturnPromise),
    ]
    private let store = HKHealthStore()

    private var readTypes: Set<HKObjectType> {
        var types = Set<HKObjectType>()
        let ids: [HKQuantityTypeIdentifier] = [.bloodPressureSystolic, .bloodPressureDiastolic, .restingHeartRate, .bodyMass, .height]
        for id in ids { if let t = HKObjectType.quantityType(forIdentifier: id) { types.insert(t) } }
        return types
    }

    @objc func available(_ call: CAPPluginCall) {
        call.resolve(["available": HKHealthStore.isHealthDataAvailable()])
    }

    // Shows Apple's own permission sheet. iOS never tells apps which items the person allowed, so the page
    // reads afterwards and simply finds nothing for items that were not allowed.
    @objc func connect(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable() else { call.reject("Apple Health isn't available on this device", "unavailable"); return }
        store.requestAuthorization(toShare: nil, read: readTypes) { ok, error in
            if ok { call.resolve() } else { call.reject(error?.localizedDescription ?? "Not allowed", "failed") }
        }
    }

    private static let dayFormat: DateFormatter = {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd"
        return f
    }()

    // One average per day for a quantity, over the last `days` days.
    private func daily(_ id: HKQuantityTypeIdentifier, unit: HKUnit, days: Int, done: @escaping ([[String: Any]]) -> Void) {
        guard let type = HKQuantityType.quantityType(forIdentifier: id) else { done([]); return }
        let cal = Calendar.current
        let end = Date()
        let start = cal.startOfDay(for: cal.date(byAdding: .day, value: -days, to: end) ?? end)
        let predicate = HKQuery.predicateForSamples(withStart: start, end: end, options: .strictStartDate)
        let query = HKStatisticsCollectionQuery(quantityType: type, quantitySamplePredicate: predicate,
                                                options: .discreteAverage, anchorDate: start,
                                                intervalComponents: DateComponents(day: 1))
        query.initialResultsHandler = { _, results, _ in
            var out: [[String: Any]] = []
            results?.enumerateStatistics(from: start, to: end) { stats, _ in
                if let q = stats.averageQuantity() {
                    out.append(["date": HealthDataPlugin.dayFormat.string(from: stats.startDate), "value": q.doubleValue(for: unit)])
                }
            }
            done(out)
        }
        store.execute(query)
    }

    @objc func read(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable() else { call.reject("Apple Health isn't available on this device", "unavailable"); return }
        let days = min(max(call.getInt("days") ?? 730, 1), 3650)
        let group = DispatchGroup()
        var result: [String: Any] = [:]
        let lock = NSLock()
        let jobs: [(String, HKQuantityTypeIdentifier, HKUnit)] = [
            ("sbp", .bloodPressureSystolic, .millimeterOfMercury()),
            ("dbp", .bloodPressureDiastolic, .millimeterOfMercury()),
            ("hr", .restingHeartRate, HKUnit.count().unitDivided(by: .minute())),
            ("weightKg", .bodyMass, .gramUnit(with: .kilo)),
            ("heightCm", .height, .meterUnit(with: .centi)),
        ]
        for (key, id, unit) in jobs {
            group.enter()
            daily(id, unit: unit, days: days) { rows in
                lock.lock(); result[key] = rows; lock.unlock()
                group.leave()
            }
        }
        group.notify(queue: .main) { call.resolve(result) }
    }

    // ----- Health Records (lab results and vital signs a hospital has sent to the Health app) -----
    // Asked for separately from the measurements above, and only when the patient taps "Connect Health Records".
    // Needs the Clinical Health Records capability (App.entitlements) and NSHealthClinicalHealthRecordsShareUsageDescription.
    // Each record is handed to the page as the hospital wrote it (FHIR), and the page picks out the tests it charts,
    // exactly as it does for the MyChart connection. Nothing is written, and nothing leaves the phone.
    private let recordJobs: [(String, HKClinicalTypeIdentifier)] = [("labs", .labResultRecord), ("vitals", .vitalSignRecord)]

    private var recordsSupported: Bool {
        return HKHealthStore.isHealthDataAvailable() && store.supportsHealthRecords()
    }

    @objc func recordsAvailable(_ call: CAPPluginCall) {
        call.resolve(["available": recordsSupported])
    }

    @objc func recordsConnect(_ call: CAPPluginCall) {
        guard recordsSupported else { call.reject("Health Records isn't available on this device", "unavailable"); return }
        var types = Set<HKObjectType>()
        for (_, id) in recordJobs { if let t = HKObjectType.clinicalType(forIdentifier: id) { types.insert(t) } }
        store.requestAuthorization(toShare: nil, read: types) { ok, error in
            if ok { call.resolve() } else { call.reject(error?.localizedDescription ?? "Not allowed", "failed") }
        }
    }

    // Resolves with { labs: [{ json, source }], vitals: [{ json, source }] }: each record's FHIR text and the name
    // of the hospital it came from. Records the person didn't allow simply aren't there.
    @objc func recordsRead(_ call: CAPPluginCall) {
        guard recordsSupported else { call.reject("Health Records isn't available on this device", "unavailable"); return }
        let group = DispatchGroup()
        var result: [String: Any] = [:]
        let lock = NSLock()
        for (key, id) in recordJobs {
            guard let type = HKObjectType.clinicalType(forIdentifier: id) else { continue }
            group.enter()
            let query = HKSampleQuery(sampleType: type, predicate: nil, limit: HKObjectQueryNoLimit, sortDescriptors: nil) { _, samples, _ in
                var rows: [[String: Any]] = []
                for sample in samples ?? [] {
                    guard let record = sample as? HKClinicalRecord, let fhir = record.fhirResource,
                          let text = String(data: fhir.data, encoding: .utf8) else { continue }
                    rows.append(["json": text, "source": record.sourceRevision.source.name])
                }
                lock.lock(); result[key] = rows; lock.unlock()
                group.leave()
            }
            store.execute(query)
        }
        group.notify(queue: .main) { call.resolve(result) }
    }

    // ----- Medications (the Medications section of the Health app, iOS 26 and later) -----
    // Asked for only when the patient taps "Apple Health" on the Import medications page. iOS shows its own sheet,
    // where the person picks which medicines to share. The page gets each medicine's name as the Health app shows it
    // ("Lisinopril 10 mg Oral Tablet") and whether it is archived (no longer taken). Nothing is written to Apple Health,
    // and nothing leaves the phone. Built only with Xcode 26 or later; older iPhones simply don't offer it.
    @objc func medsAvailable(_ call: CAPPluginCall) {
        var ok = false
        #if compiler(>=6.2)
        if #available(iOS 26.0, *) { ok = HKHealthStore.isHealthDataAvailable() }
        #endif
        call.resolve(["available": ok])
    }

    @objc func medsConnect(_ call: CAPPluginCall) {
        #if compiler(>=6.2)
        if #available(iOS 26.0, *), HKHealthStore.isHealthDataAvailable() {
            Task {
                do {
                    try await self.store.requestPerObjectReadAuthorization(for: .userAnnotatedMedicationType(), predicate: nil)
                    call.resolve()
                } catch {
                    call.reject(error.localizedDescription, "failed")
                }
            }
            return
        }
        #endif
        call.reject("Medications from Apple Health need iOS 26 or later", "unavailable")
    }

    // Resolves with { meds: [{ name, nickname, archived }] }: only the medicines the person chose to share.
    @objc func medsRead(_ call: CAPPluginCall) {
        #if compiler(>=6.2)
        if #available(iOS 26.0, *), HKHealthStore.isHealthDataAvailable() {
            Task {
                do {
                    let list = try await HKUserAnnotatedMedicationQueryDescriptor().result(for: self.store)
                    let rows: [[String: Any]] = list.map { m in
                        ["name": m.medication.displayText, "nickname": m.nickname ?? "", "archived": m.isArchived]
                    }
                    call.resolve(["meds": rows])
                } catch {
                    call.reject(error.localizedDescription, "failed")
                }
            }
            return
        }
        #endif
        call.resolve(["meds": []])
    }
}


// Reads the words in a photo (a medication list), on the iPhone itself with Apple's Vision text recognition.
// The picture is never saved or sent anywhere; only the text found goes back to the page, with where each line sits
// (0 to 1000 across and up the picture), so the page can put the words of one row back together.
@objc(TextReaderPlugin)
public class TextReaderPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "TextReaderPlugin"
    public let jsName = "TextReader"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "read", returnType: CAPPluginReturnPromise),
    ]

    private static func orientation(_ o: UIImage.Orientation) -> CGImagePropertyOrientation {
        switch o {
        case .up: return .up
        case .down: return .down
        case .left: return .left
        case .right: return .right
        case .upMirrored: return .upMirrored
        case .downMirrored: return .downMirrored
        case .leftMirrored: return .leftMirrored
        case .rightMirrored: return .rightMirrored
        @unknown default: return .up
        }
    }

    // { data: the picture as base64 (JPEG or PNG) } -> { items: [{ text, x, y, w, h, words: [{ text, x, y, w, h }] }] }
    @objc func read(_ call: CAPPluginCall) {
        guard let b64 = call.getString("data"), let data = Data(base64Encoded: b64, options: .ignoreUnknownCharacters),
              let image = UIImage(data: data), let cg = image.cgImage else {
            call.reject("This picture couldn't be opened", "failed"); return
        }
        let orient = TextReaderPlugin.orientation(image.imageOrientation)
        DispatchQueue.global(qos: .userInitiated).async {
            let request = VNRecognizeTextRequest { req, error in
                if let error = error { call.reject(error.localizedDescription, "failed"); return }
                var items: [[String: Any]] = []
                for case let obs as VNRecognizedTextObservation in req.results ?? [] {
                    guard let best = obs.topCandidates(1).first else { continue }
                    let b = obs.boundingBox
                    // Each word with its own box too: a line of a lab table can cross several columns, and the page
                    // needs to know which column each number sits under.
                    let s = best.string
                    var words: [[String: Any]] = []
                    var i = s.startIndex
                    while i < s.endIndex {
                        if s[i] == " " || s[i] == "\t" || s[i] == "\n" { i = s.index(after: i); continue }
                        var j = i
                        while j < s.endIndex && s[j] != " " && s[j] != "\t" && s[j] != "\n" { j = s.index(after: j) }
                        let found: VNRectangleObservation? = try? best.boundingBox(for: i..<j)
                        if let box = found {
                            let wb = box.boundingBox
                            words.append(["text": String(s[i..<j]), "x": wb.minX * 1000, "y": wb.minY * 1000, "w": wb.width * 1000, "h": wb.height * 1000])
                        }
                        i = j
                    }
                    items.append(["text": s, "x": b.minX * 1000, "y": b.minY * 1000, "w": b.width * 1000, "h": b.height * 1000, "words": words])
                }
                call.resolve(["items": items])
            }
            request.recognitionLevel = .accurate
            // Medicine names aren't dictionary words, so the reader shouldn't "correct" them.
            request.usesLanguageCorrection = false
            let handler = VNImageRequestHandler(cgImage: cg, orientation: orient, options: [:])
            do { try handler.perform([request]) } catch { call.reject(error.localizedDescription, "failed") }
        }
    }
}


// Apple Watch, used by src/native.js. The phone sends the watch its Quick Log buttons (the current disease, in the
// patient's language). The watch sends back what was tapped or said, directly from the watch to this iPhone over
// WatchConnectivity: never through a server. Entries wait in a small file in the app's own storage until the patient
// opens and unlocks the app, which then adds them to the encrypted record and deletes them here.
final class WatchLink: NSObject, WCSessionDelegate {
    static let shared = WatchLink()
    private let queue = DispatchQueue(label: "com.myrarediseasetracker.app.watch")
    private var lastConfig: String?

    private var fileURL: URL {
        let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir.appendingPathComponent("watch-pending.json")
    }

    func start() {
        guard WCSession.isSupported() else { return }
        let session = WCSession.default
        if session.delegate == nil { session.delegate = self }
        if session.activationState != .activated { session.activate() }
    }

    var status: [String: Any] {
        guard WCSession.isSupported() else { return ["paired": false, "installed": false] }
        let s = WCSession.default
        guard s.activationState == .activated else { return ["paired": false, "installed": false, "starting": true] }
        return ["paired": s.isPaired, "installed": s.isWatchAppInstalled]
    }

    // The newest Quick Log setup. Kept so it can be sent again once the watch app is installed.
    func setConfig(_ json: String) {
        queue.sync { lastConfig = json }
        // Button names only (no health data), kept so the watch can ask for them before the app is opened.
        UserDefaults.standard.set(json, forKey: "mrdt-watch-config")
        sendConfig()
    }
    private func savedConfig() -> String? {
        return queue.sync { lastConfig } ?? UserDefaults.standard.string(forKey: "mrdt-watch-config")
    }
    // The phone's side of the shared "context": the watch's buttons, plus receipts ("ack") for the entries that
    // arrived here, so the watch can mark them sent and stop resending them.
    private func sendConfig() {
        guard WCSession.isSupported() else { return }
        let s = WCSession.default
        guard s.activationState == .activated, s.isPaired, s.isWatchAppInstalled else {
            print("[MRDT watch] phone: not sending to watch (activated \(s.activationState == .activated), paired \(s.isPaired), installed \(s.isWatchAppInstalled))")
            return
        }
        var ctx: [String: Any] = ["ack": seenIds().suffix(100).map { $0 }]
        if let json = savedConfig() { ctx["config"] = json }
        do { try s.updateApplicationContext(ctx) } catch { print("[MRDT watch] phone: context error \(error)") }
    }

    // Ids of entries already received, so one sent two ways (or twice) is only added once.
    private func seenIds() -> [String] { UserDefaults.standard.stringArray(forKey: "mrdt-watch-seen") ?? [] }

    // ---- Entries waiting for the app ----
    func readPending() -> [[String: Any]] {
        return queue.sync { self.load() }
    }
    func clear(_ ids: Set<String>) {
        queue.sync {
            let left = self.load().filter { !ids.contains(($0["id"] as? String) ?? "") }
            self.save(left)
        }
    }
    private func load() -> [[String: Any]] {
        guard let data = try? Data(contentsOf: fileURL),
              let list = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]] else { return [] }
        return list
    }
    private func save(_ list: [[String: Any]]) {
        guard let data = try? JSONSerialization.data(withJSONObject: list) else { return }
        // Readable after the phone's first unlock since restart, so entries can arrive while the phone is locked.
        try? data.write(to: fileURL, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
        // Not copied into iCloud or computer backups: it only holds entries on their way into the record.
        var url = fileURL
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        try? url.setResourceValues(values)
    }
    private func add(_ item: [String: Any]) {
        // Only the fields the app uses, with sensible limits.
        guard let id = item["id"] as? String, !id.isEmpty, id.count <= 64,
              let kind = item["kind"] as? String, ["score", "event", "voice"].contains(kind) else { return }
        var clean: [String: Any] = ["id": id, "kind": kind]
        // "premeds" and "minutes" come with an infusion reaction: the premedications taken and the infusion time.
        for key in ["person", "date", "metric", "type", "ask", "premeds"] {
            if let v = item[key] as? String, v.count <= 64 { clean[key] = v }
        }
        if let v = item["value"] as? NSNumber { clean["value"] = v }
        if let v = item["minutes"] as? NSNumber { clean["minutes"] = v }
        if let t = item["text"] as? String { clean["text"] = String(t.prefix(600)) }
        let isNew: Bool = queue.sync {
            var seen = self.seenIds()
            if seen.contains(id) { return false }
            seen.append(id)
            UserDefaults.standard.set(Array(seen.suffix(300)), forKey: "mrdt-watch-seen")
            var list = self.load()
            list.append(clean)
            self.save(Array(list.suffix(500)))
            return true
        }
        print("[MRDT watch] phone: received \(kind) \(id.prefix(8)) \(isNew ? "(new)" : "(already had it)")")
        // Tell the app's page, so a tap shows up right away when the app is open.
        if isNew { DispatchQueue.main.async { NotificationCenter.default.post(name: WatchLink.arrived, object: nil) } }
    }
    static let arrived = Notification.Name("MRDTWatchEntryArrived")

    // ---- WCSessionDelegate ----
    func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        print("[MRDT watch] phone: link ready (\(activationState.rawValue)), paired \(session.isPaired), watch app installed \(session.isWatchAppInstalled)")
        // Entries the watch left in its context while this app was closed.
        receiveOutbox(session.receivedApplicationContext)
        sendConfig()
    }
    // The watch keeps everything not yet confirmed in its context ("outbox"), which reaches the phone even when
    // direct messages can't. Then the phone confirms with its "ack" list.
    private func receiveOutbox(_ ctx: [String: Any]) {
        guard let json = ctx["outbox"] as? String, let data = json.data(using: .utf8),
              let list = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]] else { return }
        list.forEach { add($0) }
    }
    func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String: Any]) {
        receiveOutbox(applicationContext)
        sendConfig()
    }
    func sessionDidBecomeInactive(_ session: WCSession) {}
    func sessionDidDeactivate(_ session: WCSession) { session.activate() }
    func sessionWatchStateDidChange(_ session: WCSession) { sendConfig() }
    func session(_ session: WCSession, didReceiveUserInfo userInfo: [String: Any] = [:]) { add(userInfo); sendConfig() }
    // Sent directly while the watch and phone are in reach: an entry, or the watch asking for its buttons.
    func session(_ session: WCSession, didReceiveMessageData messageData: Data, replyHandler: @escaping (Data) -> Void) {
        guard let obj = try? JSONSerialization.jsonObject(with: messageData) as? [String: Any] else { replyHandler(Data()); return }
        if obj["want"] as? String == "config" { replyHandler(Data((savedConfig() ?? "").utf8)); return }
        add(obj)
        replyHandler(Data("ok".utf8))
        sendConfig()
    }
    func session(_ session: WCSession, didReceiveMessageData messageData: Data) {
        if let obj = try? JSONSerialization.jsonObject(with: messageData) as? [String: Any] { add(obj); sendConfig() }
    }
}

@objc(WatchSyncPlugin)
public class WatchSyncPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "WatchSyncPlugin"
    public let jsName = "WatchSync"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setup", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pending", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clear", returnType: CAPPluginReturnPromise),
    ]

    override public func load() {
        NotificationCenter.default.addObserver(forName: WatchLink.arrived, object: nil, queue: .main) { [weak self] _ in
            self?.bridge?.triggerWindowJSEvent(eventName: "rdt-watch")
        }
    }

    @objc func status(_ call: CAPPluginCall) {
        call.resolve(WatchLink.shared.status)
    }

    @objc func setup(_ call: CAPPluginCall) {
        guard let json = call.getString("config"), json.count < 200_000 else { call.reject("Missing setup", "failed"); return }
        WatchLink.shared.setConfig(json)
        call.resolve()
    }

    @objc func pending(_ call: CAPPluginCall) {
        let list = WatchLink.shared.readPending()
        let data = (try? JSONSerialization.data(withJSONObject: list)) ?? Data("[]".utf8)
        call.resolve(["items": String(data: data, encoding: .utf8) ?? "[]"])
    }

    @objc func clear(_ call: CAPPluginCall) {
        guard let json = call.getString("ids"), let data = json.data(using: .utf8),
              let ids = try? JSONSerialization.jsonObject(with: data) as? [String] else { call.resolve(); return }
        WatchLink.shared.clear(Set(ids))
        call.resolve()
    }
}


// Patient portal (Epic MyChart) sign-in, used by src/App.jsx through src/native.js.
// Opens the health system's own sign-in page in Apple's secure sign-in sheet. When the patient finishes, the health
// system sends them back to com.myrarediseasetracker.app://oauth/epic with a one-time code, which goes to the page.
// The sheet keeps no cookies afterwards (ephemeral), so the portal sign-in isn't left behind on the phone.
@objc(PortalSignInPlugin)
public class PortalSignInPlugin: CAPPlugin, CAPBridgedPlugin, ASWebAuthenticationPresentationContextProviding {
    public let identifier = "PortalSignInPlugin"
    public let jsName = "PortalSignIn"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
    ]
    private var session: ASWebAuthenticationSession?

    @objc func start(_ call: CAPPluginCall) {
        guard let s = call.getString("url"), let url = URL(string: s), url.scheme == "https",
              let scheme = call.getString("scheme"), !scheme.isEmpty else { call.reject("Bad sign-in address", "failed"); return }
        // [self] is spelled out so the compiler knows this one-time block holds self on purpose; the sign-in sheet's
        // callback below still holds it weakly, so the plugin and its sheet don't keep each other alive.
        DispatchQueue.main.async { [self] in
            let session = ASWebAuthenticationSession(url: url, callbackURLScheme: scheme) { [weak self] back, error in
                self?.session = nil
                if let back = back {
                    call.resolve(["url": back.absoluteString])
                } else if let e = error as? ASWebAuthenticationSessionError, e.code == .canceledLogin {
                    call.reject("Cancelled", "cancelled")
                } else {
                    call.reject("Sign-in didn't finish", "failed")
                }
            }
            session.presentationContextProvider = self
            session.prefersEphemeralWebBrowserSession = true
            self.session = session
            if !session.start() { self.session = nil; call.reject("Sign-in couldn't open", "failed") }
        }
    }

    public func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        return bridge?.webView?.window ?? ASPresentationAnchor()
    }
}

// Web requests to the patient's health system (sign-in token and lab results), made by the phone rather than the
// page, because health systems don't accept requests from inside an app's page. Only https addresses; nothing is
// stored here, and the answer goes straight back to the page.
@objc(NativeHttpPlugin)
public class NativeHttpPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "NativeHttpPlugin"
    public let jsName = "NativeHttp"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "request", returnType: CAPPluginReturnPromise),
    ]
    private lazy var urlSession: URLSession = {
        let c = URLSessionConfiguration.ephemeral
        c.timeoutIntervalForRequest = 20
        c.httpCookieStorage = nil
        c.urlCache = nil
        return URLSession(configuration: c)
    }()

    @objc func request(_ call: CAPPluginCall) {
        guard let s = call.getString("url"), let url = URL(string: s), url.scheme == "https" else {
            call.reject("Only secure (https) addresses", "failed"); return
        }
        var req = URLRequest(url: url)
        req.httpMethod = (call.getString("method") ?? "GET").uppercased() == "POST" ? "POST" : "GET"
        if let headers = call.getObject("headers") {
            for (k, v) in headers { if let v = v as? String { req.setValue(v, forHTTPHeaderField: k) } }
        }
        if req.httpMethod == "POST", let body = call.getString("body") { req.httpBody = body.data(using: .utf8) }
        urlSession.dataTask(with: req) { data, response, error in
            if let error = error as NSError? {
                call.reject(error.code == NSURLErrorTimedOut ? "timeout" : "unreachable", "failed"); return
            }
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            let text = data.flatMap { String(data: $0, encoding: .utf8) } ?? ""
            call.resolve(["status": status, "text": text])
        }.resume()
    }
}


// Automatic lab updates from the patient's health system (Epic "dynamic client", JWT bearer), used by src/native.js.
// After the patient signs in once, the app makes its own RSA key pair here and registers the public half with the
// health system. Later, each time the app opens, it signs a short request with the private key to get a new
// one-hour pass, without asking the patient to sign in again, until the access period the patient chose ends.
// The private key stays in this iPhone's Keychain: it can't be read out, isn't backed up, and never leaves the phone.
@objc(PortalKeyPlugin)
public class PortalKeyPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PortalKeyPlugin"
    public let jsName = "PortalKey"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "publicKey", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "sign", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "remove", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "removeAll", returnType: CAPPluginReturnPromise),
    ]

    private func tagData(_ name: String) -> Data { "com.myrarediseasetracker.portal.\(name)".data(using: .utf8)! }

    private func findKey(_ name: String) -> SecKey? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassKey,
            kSecAttrApplicationTag as String: tagData(name),
            kSecAttrKeyType as String: kSecAttrKeyTypeRSA,
            kSecReturnRef as String: true,
        ]
        var item: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess, let found = item else { return nil }
        return (found as! SecKey)
    }

    private func makeKey(_ name: String) -> SecKey? {
        let attributes: [String: Any] = [
            kSecAttrKeyType as String: kSecAttrKeyTypeRSA,
            kSecAttrKeySizeInBits as String: 2048,
            kSecPrivateKeyAttrs as String: [
                kSecAttrIsPermanent as String: true,
                kSecAttrApplicationTag as String: tagData(name),
                kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly,
            ],
        ]
        var error: Unmanaged<CFError>?
        return SecKeyCreateRandomKey(attributes as CFDictionary, &error)
    }

    private static func b64url(_ d: Data) -> String {
        d.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
    }

    // The public key comes out as an RSAPublicKey (PKCS#1): SEQUENCE { modulus INTEGER, exponent INTEGER }.
    private static func modulusAndExponent(_ der: Data) -> (Data, Data)? {
        let b = [UInt8](der)
        var i = 0
        func length() -> Int? {
            guard i < b.count else { return nil }
            var n = Int(b[i]); i += 1
            if n & 0x80 != 0 {
                let count = n & 0x7f
                guard count > 0, count <= 4, i + count <= b.count else { return nil }
                n = 0
                for _ in 0..<count { n = (n << 8) | Int(b[i]); i += 1 }
            }
            return n
        }
        func integer() -> Data? {
            guard i < b.count, b[i] == 0x02 else { return nil }
            i += 1
            guard let n = length(), i + n <= b.count else { return nil }
            var bytes = Array(b[i..<(i + n)]); i += n
            while bytes.count > 1 && bytes[0] == 0 { bytes.removeFirst() }
            return Data(bytes)
        }
        guard b.first == 0x30 else { return nil }
        i = 1
        guard length() != nil, let n = integer(), let e = integer() else { return nil }
        return (n, e)
    }

    // Returns the public key (as JWK n and e), making the key pair first if this tag has none yet.
    @objc func publicKey(_ call: CAPPluginCall) {
        guard let name = call.getString("tag"), !name.isEmpty else { call.reject("No key name", "failed"); return }
        guard let key = findKey(name) ?? makeKey(name), let pub = SecKeyCopyPublicKey(key) else {
            call.reject("The key couldn't be made", "failed"); return
        }
        var error: Unmanaged<CFError>?
        guard let der = SecKeyCopyExternalRepresentation(pub, &error) as Data?,
              let parts = PortalKeyPlugin.modulusAndExponent(der) else {
            call.reject("The key couldn't be read", "failed"); return
        }
        call.resolve(["n": PortalKeyPlugin.b64url(parts.0), "e": PortalKeyPlugin.b64url(parts.1)])
    }

    // Signs the text with RS384 (RSA PKCS#1 v1.5, SHA-384) and returns the signature, base64url.
    @objc func sign(_ call: CAPPluginCall) {
        guard let name = call.getString("tag"), let text = call.getString("data"), let data = text.data(using: .utf8) else {
            call.reject("Nothing to sign", "failed"); return
        }
        guard let key = findKey(name) else { call.reject("No key", "missing"); return }
        var error: Unmanaged<CFError>?
        guard let sig = SecKeyCreateSignature(key, .rsaSignatureMessagePKCS1v15SHA384, data as CFData, &error) as Data? else {
            call.reject("The request couldn't be signed", "failed"); return
        }
        call.resolve(["signature": PortalKeyPlugin.b64url(sig)])
    }

    @objc func remove(_ call: CAPPluginCall) {
        guard let name = call.getString("tag") else { call.resolve(); return }
        let query: [String: Any] = [kSecClass as String: kSecClassKey, kSecAttrApplicationTag as String: tagData(name)]
        SecItemDelete(query as CFDictionary)
        call.resolve()
    }

    // "Delete my account": removes every health record connection key this app made, for every person on the phone.
    @objc func removeAll(_ call: CAPPluginCall) {
        let prefix = "com.myrarediseasetracker.portal.".data(using: .utf8)!
        let query: [String: Any] = [
            kSecClass as String: kSecClassKey,
            kSecReturnAttributes as String: true,
            kSecMatchLimit as String: kSecMatchLimitAll,
        ]
        var found: CFTypeRef?
        if SecItemCopyMatching(query as CFDictionary, &found) == errSecSuccess, let items = found as? [[String: Any]] {
            for item in items {
                guard let tag = item[kSecAttrApplicationTag as String] as? Data, tag.starts(with: prefix) else { continue }
                SecItemDelete([kSecClass as String: kSecClassKey, kSecAttrApplicationTag as String: tag] as CFDictionary)
            }
        }
        call.resolve()
    }
}


// "Rate the app": asks iOS to show Apple's own rating box, so the star rating and review go to the App Store.
// Apple decides whether the box appears (at most a few times a year, and never in TestFlight). Nothing goes to us.
@objc(ReviewPlugin)
public class ReviewPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ReviewPlugin"
    public let jsName = "Review"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "request", returnType: CAPPluginReturnPromise),
    ]

    @objc func request(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let scene = UIApplication.shared.connectedScenes.first { $0.activationState == .foregroundActive } as? UIWindowScene
            if let scene = scene { SKStoreReviewController.requestReview(in: scene) }
            call.resolve(["asked": scene != nil])
        }
    }
}


// The "How are you doing?" nudge, used by src/App.jsx through src/native.js.
// These are local notifications: the iPhone shows them itself at the times the app asked for. Nothing is sent to or
// from a server, and the notification holds no health information. Tapping one opens the app.
@objc(NudgePlugin)
public class NudgePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "NudgePlugin"
    public let jsName = "Nudge"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "request", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "schedule", returnType: CAPPluginReturnPromise),
    ]
    private let prefix = "mrdt-nudge-"

    @objc func status(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().getNotificationSettings { settings in
            let granted = settings.authorizationStatus == .authorized || settings.authorizationStatus == .provisional
            call.resolve(["granted": granted, "asked": settings.authorizationStatus != .notDetermined])
        }
    }

    @objc func request(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { granted, _ in
            call.resolve(["granted": granted, "asked": true])
        }
    }

    // Replaces the nudges that are waiting with new ones at the given times (milliseconds since 1970, as a JSON list).
    @objc func schedule(_ call: CAPPluginCall) {
        let title = call.getString("title") ?? ""
        let body = call.getString("body") ?? ""
        var times: [Double] = []
        if let json = call.getString("times"), let data = json.data(using: .utf8),
           let list = try? JSONSerialization.jsonObject(with: data) as? [NSNumber] {
            times = list.map { $0.doubleValue }
        }
        let center = UNUserNotificationCenter.current()
        let prefix = self.prefix
        center.getPendingNotificationRequests { waiting in
            center.removePendingNotificationRequests(withIdentifiers: waiting.map { $0.identifier }.filter { $0.hasPrefix(prefix) })
            let now = Date().timeIntervalSince1970
            for (i, ms) in times.prefix(8).enumerated() {
                let wait = ms / 1000 - now
                if wait < 60 || title.isEmpty { continue }
                let content = UNMutableNotificationContent()
                content.title = title
                content.body = body
                content.sound = .default
                let trigger = UNTimeIntervalNotificationTrigger(timeInterval: wait, repeats: false)
                center.add(UNNotificationRequest(identifier: "\(prefix)\(i)", content: content, trigger: trigger))
            }
            call.resolve()
        }
    }
}


// Saving an exported file (the charts PDF), used by src/App.jsx through src/native.js.
// The file is saved in the app's Documents folder, which the Files app shows as On My iPhone > My RDT
// (UIFileSharingEnabled and LSSupportsOpeningDocumentsInPlace in Info.plist). Then it opens right away in Apple's
// preview, which has a Share button for sending, printing or saving it somewhere else. Nothing leaves the phone
// unless the patient shares it.
//
// A backup file is saved another way (saveAs): it has to still be there after the app is deleted, and the app's own
// Documents folder is deleted with the app. So the iPhone's own "save to Files" screen opens with the file ready
// under its name, and the patient chooses where it goes (iCloud Drive, On My iPhone, a folder of their own).
@objc(FileExportPlugin)
public class FileExportPlugin: CAPPlugin, CAPBridgedPlugin, QLPreviewControllerDataSource, UIDocumentPickerDelegate {
    public let identifier = "FileExportPlugin"
    public let jsName = "FileExport"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "save", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "open", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "saveAs", returnType: CAPPluginReturnPromise),
    ]
    private var previewURL: URL?
    private var saveAsCall: CAPPluginCall?
    private var saveAsFolder: URL?

    // Where a backup waits, for the few moments the save screen is open. Emptied when the app starts and after each save.
    private func waitingRoom() -> URL {
        return FileManager.default.temporaryDirectory.appendingPathComponent("backup-to-save", isDirectory: true)
    }

    override public func load() {
        try? FileManager.default.removeItem(at: waitingRoom())
    }

    // { name, text } -> opens the iPhone's "save to Files" screen for a file with that name and that text in it.
    // Resolves { saved: true, name } once the patient has saved it; rejects with "cancelled" if they close the screen.
    @objc func saveAs(_ call: CAPPluginCall) {
        guard let name = safeName(call.getString("name")),
              let text = call.getString("text"), let bytes = text.data(using: .utf8) else {
            call.reject("Bad file", "failed"); return
        }
        // A folder of its own for each file, so the file keeps exactly the name it was given.
        let folder = waitingRoom().appendingPathComponent(UUID().uuidString, isDirectory: true)
        let url = folder.appendingPathComponent(name)
        do {
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            try bytes.write(to: url, options: [.atomic])
        } catch {
            try? FileManager.default.removeItem(at: folder)
            call.reject("The file couldn't be saved", "failed"); return
        }
        DispatchQueue.main.async {
            guard let vc = self.bridge?.viewController else {
                try? FileManager.default.removeItem(at: folder)
                call.reject("The file couldn't be saved", "failed"); return
            }
            // Only one save screen at a time: an earlier one that never answered counts as closed.
            self.finishSaveAs(savedAs: nil)
            self.saveAsCall = call
            self.saveAsFolder = folder
            // asCopy: the chosen place gets a copy, and the waiting file is removed by the app afterwards.
            let picker = UIDocumentPickerViewController(forExporting: [url], asCopy: true)
            picker.delegate = self
            picker.shouldShowFileExtensions = true
            var top: UIViewController = vc
            while let shown = top.presentedViewController { top = shown }
            top.present(picker, animated: true)
        }
    }

    public func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        finishSaveAs(savedAs: urls.first?.lastPathComponent ?? "")
    }

    public func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        finishSaveAs(savedAs: nil)
    }

    // Answers the page and removes the waiting file (a little later, so the copy to the chosen place is surely done).
    private func finishSaveAs(savedAs: String?) {
        if let folder = saveAsFolder {
            DispatchQueue.main.asyncAfter(deadline: .now() + 5) { try? FileManager.default.removeItem(at: folder) }
        }
        saveAsFolder = nil
        guard let call = saveAsCall else { return }
        saveAsCall = nil
        if let name = savedAs { call.resolve(["saved": true, "name": name]) } else { call.reject("Cancelled", "cancelled") }
    }

    private func documents() -> URL {
        return FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
    }

    // Only a plain file name (no folders), so a file can only ever land in the app's own Documents folder.
    private func safeName(_ raw: String?) -> String? {
        guard let name = raw?.trimmingCharacters(in: .whitespacesAndNewlines), !name.isEmpty, name.count <= 120,
              !name.contains("/"), !name.contains("\\"), !name.hasPrefix(".") else { return nil }
        return name
    }

    // { name, data (base64), open (true to show it right away) } -> { name, folder }
    @objc func save(_ call: CAPPluginCall) {
        guard let name = safeName(call.getString("name")),
              let b64 = call.getString("data"), let bytes = Data(base64Encoded: b64) else {
            call.reject("Bad file", "failed"); return
        }
        let url = documents().appendingPathComponent(name)
        do {
            try bytes.write(to: url, options: [.atomic, .completeFileProtection])
        } catch {
            call.reject("The file couldn't be saved", "failed"); return
        }
        if call.getBool("open") ?? true { present(url) }
        call.resolve(["name": name, "folder": "On My iPhone"])
    }

    // { name } -> opens a file saved earlier, if it is still there.
    @objc func open(_ call: CAPPluginCall) {
        guard let name = safeName(call.getString("name")) else { call.reject("Bad file", "failed"); return }
        let url = documents().appendingPathComponent(name)
        guard FileManager.default.fileExists(atPath: url.path) else { call.reject("Not found", "missing"); return }
        present(url)
        call.resolve()
    }

    private func present(_ url: URL) {
        DispatchQueue.main.async {
            guard let vc = self.bridge?.viewController else { return }
            self.previewURL = url
            let preview = QLPreviewController()
            preview.dataSource = self
            var top: UIViewController = vc
            while let shown = top.presentedViewController { top = shown }
            top.present(preview, animated: true)
        }
    }

    public func numberOfPreviewItems(in controller: QLPreviewController) -> Int {
        return previewURL == nil ? 0 : 1
    }

    public func previewController(_ controller: QLPreviewController, previewItemAt index: Int) -> QLPreviewItem {
        return (previewURL ?? documents()) as NSURL
    }
}


// Journal pictures: a second copy on the iPhone (used by src/native.js and src/pictures.js).
// The app keeps journal pictures in the web view's storage, locked with the record key. iOS can, rarely, clear that
// storage, so each locked picture is also written here, as a file in the app's private Application Support folder
// (not the Files app). The bytes are already locked by the app: without the person's password they can't be opened.
// They are treated like the record itself: kept on this phone only, never sent anywhere.
public class PictureFilesPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PictureFilesPlugin"
    public let jsName = "PictureFiles"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "put", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "get", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "remove", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clear", returnType: CAPPluginReturnPromise),
    ]

    private func folder() throws -> URL {
        let base = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
        let dir = base.appendingPathComponent("JournalPictures", isDirectory: true)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir
    }

    // Only the app's own picture ids (letters and digits), so a file can only ever be inside this folder.
    private func fileURL(_ raw: String?) -> URL? {
        guard let id = raw, id.count >= 8, id.count <= 40,
              id.unicodeScalars.allSatisfy({ CharacterSet.alphanumerics.contains($0) && $0.isASCII }),
              let dir = try? folder() else { return nil }
        return dir.appendingPathComponent(id + ".pic")
    }

    // { id, data (base64 of the locked picture) }
    @objc func put(_ call: CAPPluginCall) {
        guard let url = fileURL(call.getString("id")), let b64 = call.getString("data"),
              let bytes = Data(base64Encoded: b64) else { call.reject("Bad picture", "failed"); return }
        DispatchQueue.global(qos: .userInitiated).async {
            do {
                // Readable after the phone's first unlock since restart, so a save that finishes as the app goes to
                // the background still works.
                try bytes.write(to: url, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
                call.resolve()
            } catch {
                call.reject("The picture couldn't be saved", "failed")
            }
        }
    }

    // { id } -> { data } ("" if there is no such picture)
    @objc func get(_ call: CAPPluginCall) {
        guard let url = fileURL(call.getString("id")) else { call.reject("Bad picture", "failed"); return }
        DispatchQueue.global(qos: .userInitiated).async {
            let data = (try? Data(contentsOf: url))?.base64EncodedString() ?? ""
            call.resolve(["data": data])
        }
    }

    @objc func remove(_ call: CAPPluginCall) {
        guard let url = fileURL(call.getString("id")) else { call.reject("Bad picture", "failed"); return }
        try? FileManager.default.removeItem(at: url)
        call.resolve()
    }

    // Only when everything on the phone is erased (the person lost both their password and recovery code).
    @objc func clear(_ call: CAPPluginCall) {
        if let dir = try? folder() { try? FileManager.default.removeItem(at: dir) }
        call.resolve()
    }
}
