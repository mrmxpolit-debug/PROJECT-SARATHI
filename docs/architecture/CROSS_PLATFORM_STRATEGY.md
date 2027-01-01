# PROJECT SĀRATHI — CROSS-PLATFORM STRATEGY (`SAR-XPLAT-001`)

**Version:** 1.0 (M5 Multi-OS Architecture Strategy)  
**Client direction (F01, Web convergence proposed for M12):** Flutter + Dart (Riverpod) across **Windows, macOS, Linux, Android, iOS, and Web**<br>
**Honesty Rule (`M4 / NFR-Portability`):** Never claim OS support from shared source code alone; each target requires independent CI builds, native permission verification, and real device/runner tests.

---

## 1. Platform Support & Readiness Matrix

| Platform | Prototype State | Canonical Milestone | Primary UI Shell & Features | Native Capability Bridges |
|---|---|---|---|---|
| **Web** | Active (`React + Vite + Express`) → M12 Flutter Web convergence | M5 (Proto) / M12 (Canon) | Full 3-mode workspace, `⌘1–5`, `⌘K`, Web Speech + `AnalyserNode` | Web Crypto, `SpeechRecognition` (vendor-dependent), `SpeechSynthesis`, FileReader `.txt/.md/.csv/.json` |
| **Windows** | Not Built (`Target`) | M12 | Adaptive desktop rail, global hotkey, tray companion presence, window-focus mode | WinRT/DPAPI secure credential store, WASAPI mic/audio, global hotkeys, signed Local Bridge |
| **macOS** | Not Built (`Target`) | M12 | Menu-bar / translucent desktop panel, `⌘` shortcuts, dark navy native titlebar | Keychain Services, AVFoundation mic/speech, Apple notarization & hardened runtime |
| **Linux** | Not Built (`Target`) | M12 | X11/Wayland desktop shell, system tray integration, CLI/dev companion handoff | Secret Service (`libsecret`), PipeWire/PulseAudio, XDG desktop portal file picker |
| **Android** | Not Built (`Target`) | M13 | Bottom tab + floating Sārathi orb, push notifications, voice quick sheet | Android Keystore + BiometricPrompt, Speech/AudioRecord runtime permissions, foreground voice notice |
| **iOS** | Not Built (`Target`) | M13 | SwiftUI/Cupertino adaptive Flutter widgets, lock-screen/Siri shortcut hooks (post-M13) | iOS Keychain + FaceID/TouchID (`LocalAuthentication`), `AVAudioSession`, App Store privacy manifest |

---

## 2. Shared Codebase vs. Platform Channel Interfaces

To avoid business-logic duplication across 6 targets, Flutter isolates pure domain/state packages from thin `PlatformBridge` interfaces:

1. **Shared Dart Packages (`90%+` shared code target):**
   - `sarathi_core`: Typed `/v1` OpenAPI client, SSE/WebSocket stream state machine, `ParameterDigest` canonicalizer, and offline queue models.
   - `sarathi_state`: Riverpod providers for `Companion`, `Operator`, `Research`, `Memory`, and `Policy` state.
   - `sarathi_ui`: Deep-navy/light adaptive tokens, `SarathiEmblem`, accessible shortcut/focus managers, and `en` / `hi` localization bundles.
2. **Thin OS Platform Channels (`10%` platform-specific):**
   - `SecureCredentialStore` (`Keychain` / `Android Keystore` / `Windows DPAPI` / `libsecret`).
   - `BiometricStepUpGate` (OS biometric confirmation before signing high-risk Policy Plane digests).
   - `AudioCaptureAndPlayback` (hardware mic indicator sync, PCM chunk streaming, background interruption handling).
   - `ScopedDesktopConnector` (desktop-only signed local agent communicating over localhost/IPC with strict allowlisted commands—never enabled on mobile or untrusted web).

---

## 3. Native Permissions, Telemetry & Packaging Rules

- **Zero Silent Background Capture:** Microphone, screen context, clipboard, and folder watchers default to `OFF` and require both OS runtime permission AND Sārathi server-policy scope.
- **Explicit Desktop/Mobile Release Signing:** Authenticode (Windows), Developer ID + Notarization (macOS), signed AppImage/Flatpak (Linux), Play App Signing (Android), TestFlight/App Store provisioning (iOS).
- **Web Prototype Independence:** Browser prototype stays intact on React + Vite + Express for rapid verification and fallback demoing without blocking native Flutter milestones.
