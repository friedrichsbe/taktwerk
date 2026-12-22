package app.taktwerk;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(OutputPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        // Zurück schließt erst, was in der App offen ist (src/back.ts). Ist nichts offen,
        // geht die App in den Hintergrund und bleibt, wie sie war.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView view = getBridge() == null ? null : getBridge().getWebView();
                if (view != null && view.canGoBack()) view.goBack();
                else moveTaskToBack(true);
            }
        });
    }
}
