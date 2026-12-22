package br.com.fineapps.fitness.dev;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

/* Peso de hoje e peso desejado: arquivo em getNoBackupFilesDir(), fora da cópia de segurança e da passagem entre aparelhos. */
@CapacitorPlugin(name = "Pesos")
public class PesosPlugin extends Plugin {
    private File arquivo() {
        return new File(getContext().getNoBackupFilesDir(), "pesos.json");
    }

    @PluginMethod
    public void ler(PluginCall call) {
        String texto = "";
        File f = arquivo();
        if (f.exists()) {
            try (FileInputStream in = new FileInputStream(f)) {
                byte[] dados = new byte[(int) f.length()];
                int lidos = 0;
                while (lidos < dados.length) {
                    int n = in.read(dados, lidos, dados.length - lidos);
                    if (n < 0) break;
                    lidos += n;
                }
                texto = new String(dados, 0, lidos, StandardCharsets.UTF_8);
            } catch (IOException e) {
                call.reject("leitura"); // sem detalhe: o peso não vai para registro nenhum
                return;
            }
        }
        JSObject r = new JSObject();
        r.put("texto", texto);
        call.resolve(r);
    }

    @PluginMethod
    public void gravar(PluginCall call) {
        try (FileOutputStream out = new FileOutputStream(arquivo())) {
            out.write(call.getString("texto", "").getBytes(StandardCharsets.UTF_8));
        } catch (IOException e) {
            call.reject("gravacao");
            return;
        }
        call.resolve();
    }

    @PluginMethod
    public void apagar(PluginCall call) {
        File f = arquivo();
        if (f.exists() && !f.delete()) {
            call.reject("apagar");
            return;
        }
        call.resolve();
    }
}
