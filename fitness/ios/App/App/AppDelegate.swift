import UIKit
import Capacitor

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Override point for customization after application launch.
        return true
    }

    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Use this method to release shared resources, save user data, invalidate timers, and store enough application state information to restore your application to its current state in case it is terminated later.
        // If your application supports background execution, this method is called instead of applicationWillTerminate: when the user quits.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    func application(_ application: UIApplication,
                     configurationForConnecting connectingSceneSession: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Default Configuration",
                                          sessionRole: connectingSceneSession.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}

class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(PesosPlugin())
    }
}

// Peso de hoje e peso desejado: arquivo em Application Support marcado para ficar fora da cópia de segurança.
@objc(PesosPlugin)
class PesosPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "PesosPlugin"
    let jsName = "Pesos"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "ler", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "gravar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "apagar", returnType: CAPPluginReturnPromise)
    ]

    private func arquivo() throws -> URL {
        let pasta = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
        return pasta.appendingPathComponent("pesos.json")
    }

    @objc func ler(_ call: CAPPluginCall) {
        do {
            let url = try arquivo()
            let existe = FileManager.default.fileExists(atPath: url.path)
            let texto = existe ? try String(contentsOf: url, encoding: .utf8) : ""
            call.resolve(["texto": texto])
        } catch { call.reject("leitura") }
    }

    @objc func gravar(_ call: CAPPluginCall) {
        do {
            var url = try arquivo()
            try Data((call.getString("texto") ?? "").utf8).write(to: url, options: .atomic)
            var v = URLResourceValues()
            v.isExcludedFromBackup = true // a gravação atômica cria outro arquivo: marcar toda vez
            try url.setResourceValues(v)
            call.resolve()
        } catch { call.reject("gravacao") }
    }

    @objc func apagar(_ call: CAPPluginCall) {
        do {
            let url = try arquivo()
            if FileManager.default.fileExists(atPath: url.path) { try FileManager.default.removeItem(at: url) }
            call.resolve()
        } catch { call.reject("apagar") }
    }
}
