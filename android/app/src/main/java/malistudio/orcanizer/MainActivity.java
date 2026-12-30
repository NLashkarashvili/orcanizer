package malistudio.orcanizer;

import android.content.res.Configuration;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        paintBackground();
    }

    /** The phone switched between light and dark while the app was open. */
    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        paintBackground();
    }

    /** Behind the page: the app's own colour, so nothing flashes white while the keyboard opens or closes. */
    private void paintBackground() {
        int color = ContextCompat.getColor(this, R.color.app_background);
        getWindow().getDecorView().setBackgroundColor(color);
        if (getBridge() != null) getBridge().getWebView().setBackgroundColor(color);
    }
}
