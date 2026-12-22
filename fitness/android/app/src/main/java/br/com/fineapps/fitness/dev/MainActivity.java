package br.com.fineapps.fitness.dev;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(PesosPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
