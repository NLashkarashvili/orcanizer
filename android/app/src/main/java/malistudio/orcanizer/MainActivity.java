package malistudio.orcanizer;

import android.content.res.Configuration;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.view.WindowManager;
import androidx.activity.EdgeToEdge;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsAnimationCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import java.util.List;

public class MainActivity extends BridgeActivity {

    private boolean keyboardMoving = false;
    private boolean keyboardWasUp = false;   // all the way up, not only on its way
    private int bottomBar = 0;               // what the page keeps clear of at the bottom without the keyboard

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        paintBackground();
        makeRoomForKeyboard();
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

    /**
     * Makes the page smaller only once the keyboard is all the way up. Capacitor does it as soon as the keyboard starts
     * to slide up, which leaves an empty strip under the page until the keyboard covers it. Going down, the page is
     * full size at once, behind the keyboard. The page hears when the keyboard starts to move, so the add bar can go up
     * together with it (see useKeyboardMoves in the page). Before Android 11 the phone doesn't say when the keyboard moves, so
     * Capacitor's way stays.
     */
    private void makeRoomForKeyboard() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R || getBridge() == null) return;
        // Tells Capacitor (SystemBars) to leave the keyboard to us
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_NOTHING);
        View page = (View) getBridge().getWebView().getParent();
        int bars = WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout();

        ViewCompat.setOnApplyWindowInsetsListener(page, (view, insets) -> {
            bottomBar = insets.getInsets(bars).bottom;
            int room = keyboardRoom(view);
            if (keyboardMoving) room = Math.min(room, view.getPaddingBottom());
            view.setPadding(0, 0, 0, room);
            if (room == 0) return insets;
            // The keyboard covers the phone's bottom bar, so the page needn't keep clear of it too
            Insets edge = insets.getInsets(bars);
            return new WindowInsetsCompat.Builder(insets)
                .setInsets(bars, Insets.of(edge.left, edge.top, edge.right, Math.max(0, edge.bottom - room)))
                .build();
        });

        Runnable stopped = () -> {
            keyboardMoving = false;
            keyboardWasUp = keyboardRoom(page) > 0;
            ViewCompat.requestApplyInsets(page);
        };

        ViewCompat.setWindowInsetsAnimationCallback(
            page,
            new WindowInsetsAnimationCompat.Callback(WindowInsetsAnimationCompat.Callback.DISPATCH_MODE_CONTINUE_ON_SUBTREE) {
                @Override
                public void onPrepare(WindowInsetsAnimationCompat animation) {
                    if ((animation.getTypeMask() & WindowInsetsCompat.Type.ime()) == 0) return;
                    keyboardMoving = true;
                    // Android 11 doesn't say so when a movement is called off before it starts: never wait longer than this
                    page.removeCallbacks(stopped);
                    page.postDelayed(stopped, 1000);
                }

                @Override
                public WindowInsetsAnimationCompat.BoundsCompat onStart(
                    WindowInsetsAnimationCompat animation,
                    WindowInsetsAnimationCompat.BoundsCompat bounds
                ) {
                    if ((animation.getTypeMask() & WindowInsetsCompat.Type.ime()) != 0) tellPage(page, animation.getDurationMillis());
                    return bounds;
                }

                @Override
                public WindowInsetsCompat onProgress(WindowInsetsCompat insets, List<WindowInsetsAnimationCompat> running) {
                    return insets;
                }

                @Override
                public void onEnd(WindowInsetsAnimationCompat animation) {
                    if ((animation.getTypeMask() & WindowInsetsCompat.Type.ime()) == 0) return;
                    page.removeCallbacks(stopped);
                    stopped.run();
                }
            }
        );
    }

    /** How much of the page the keyboard covers once it stops moving; 0 when it's away. */
    private int keyboardRoom(View page) {
        // From the window itself: what arrives at the page no longer has the keyboard in it
        WindowInsetsCompat window = ViewCompat.getRootWindowInsets(page);
        boolean up = window != null && window.isVisible(WindowInsetsCompat.Type.ime());
        int keyboard = up ? window.getInsets(WindowInsetsCompat.Type.ime()).bottom : 0;
        return Math.max(0, keyboard - getWindow().getDecorView().getPaddingBottom());
    }

    /** The keyboard starts to move: how far up things at the bottom of the page will end, and how long it takes. */
    private void tellPage(View page, long ms) {
        int room = keyboardRoom(page), now = page.getPaddingBottom();
        // With the keyboard up, the page no longer keeps clear of the phone's bottom bar
        int up = Math.max(0, room - now - (now == 0 ? Math.min(bottomBar, room) : 0));
        float density = getResources().getDisplayMetrics().density;
        String data = "{open:" + (room > 0) + ",wasUp:" + keyboardWasUp + ",up:" + up / density + ",ms:" + ms + "}";
        getBridge().eval(
            "window.Capacitor.triggerEvent('keyboardmoves','window'," + data + ");document.documentElement.classList.contains('kb-rising')",
            rising -> Log.d("Orcanizer", "Keyboard " + (room > 0 ? "up " + up : "away") + ", bar rising: " + rising)
        );
    }
}
