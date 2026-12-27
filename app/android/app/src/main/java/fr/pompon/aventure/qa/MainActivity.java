package fr.pompon.aventure.qa;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public final class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle state) {
        registerPlugin(PomponVoice.class);
        super.onCreate(state);
    }
}
