package fr.pompon.aventure.qa;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Set;

@CapacitorPlugin(name = "PomponVoice")
public final class PomponVoice extends Plugin {
    private final Handler ui = new Handler(Looper.getMainLooper());
    private TextToSpeech tts;
    private String engineStatus = "initializing";
    private PluginCall pending;
    private String pendingId;
    private String pendingVoice;
    private long serial;
    private boolean destroyed;
    private final Runnable timeout = () -> {
        String id = pendingId;
        if (id != null) {
            finish(id, "timeout");
            stopNow();
        }
    };

    @Override public void load() {
        ui.post(() -> {
            if (destroyed) return;
            try {
                tts = new TextToSpeech(getContext().getApplicationContext(), status -> ui.post(() -> init(status)));
            } catch (RuntimeException e) {
                engineStatus = "engine-unavailable";
            }
        });
    }

    private void init(int status) {
        if (destroyed || tts == null) return;
        engineStatus = status == TextToSpeech.SUCCESS ? "ready" : "engine-unavailable";
        if (!"ready".equals(engineStatus)) return;
        try {
            int r = tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) { }
                @Override public void onDone(String id) { ui.post(() -> finish(id, "completed")); }
                @Override public void onError(String id) { ui.post(() -> finish(id, "synthesis-error")); }
                @Override public void onError(String id, int errorCode) { onError(id); }
                @Override public void onStop(String id, boolean interrupted) { ui.post(() -> finish(id, "interrupted")); }
            });
            if (r != TextToSpeech.SUCCESS) engineStatus = "engine-unavailable";
        } catch (RuntimeException e) {
            engineStatus = "engine-unavailable";
        }
    }

    private List<Voice> localVoices() {
        List<Voice> local = new ArrayList<>();
        if (!"ready".equals(engineStatus) || tts == null) return local;
        Set<Voice> voices = tts.getVoices();
        if (voices == null) return local;
        for (Voice v : voices) {
            if (v == null || v.getLocale() == null || v.getName() == null) continue;
            if (!"fr".equalsIgnoreCase(v.getLocale().getLanguage()) || v.isNetworkConnectionRequired()) continue;
            Set<String> features = v.getFeatures();
            if (features != null && features.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
            local.add(v);
        }
        Collections.sort(local, (a, b) -> {
            boolean af = "FR".equals(a.getLocale().getCountry());
            boolean bf = "FR".equals(b.getLocale().getCountry());
            return af == bf ? a.getName().compareTo(b.getName()) : af ? -1 : 1;
        });
        return local;
    }

    private static JSObject result(String status, String voice) {
        JSObject r = new JSObject();
        r.put("status", status);
        if (voice != null) r.put("voice", voice);
        return r;
    }

    @PluginMethod public void voices(PluginCall call) {
        ui.post(() -> {
            try {
                List<Voice> voices = localVoices();
                String status = "ready".equals(engineStatus) && voices.isEmpty() ? "no-offline-french" : engineStatus;
                JSArray data = new JSArray();
                for (Voice v : voices) {
                    JSObject item = new JSObject();
                    item.put("name", v.getName());
                    item.put("voiceURI", v.getName());
                    item.put("lang", v.getLocale().toLanguageTag());
                    item.put("localService", true);
                    data.put(item);
                }
                JSObject r = result(status, null);
                r.put("voices", data);
                call.resolve(r);
            } catch (RuntimeException e) {
                call.resolve(result("engine-unavailable", null));
            }
        });
    }

    @PluginMethod public void speak(PluginCall call) {
        ui.post(() -> {
            try {
                String text = call.getString("text", "").trim();
                if (text.isEmpty() || text.length() > TextToSpeech.getMaxSpeechInputLength()) {
                    call.resolve(result("invalid-text", null));
                    return;
                }
                if (!"ready".equals(engineStatus)) {
                    call.resolve(result(engineStatus, null));
                    return;
                }
                List<Voice> voices = localVoices();
                if (voices.isEmpty()) {
                    call.resolve(result("no-offline-french", null));
                    return;
                }
                boolean adult = "adult".equals(call.getString("role", "child"));
                String preferred = call.getString("preferred", "");
                String other = call.getString("other", "");
                Voice selected = null;
                for (Voice v : voices) if (preferred.equals(v.getName())) { selected = v; break; }
                if (selected == null) for (Voice v : voices) if (!other.equals(v.getName())) { selected = v; break; }
                if (selected == null) selected = voices.get(0);
                stopNow();
                if (tts.setVoice(selected) != TextToSpeech.SUCCESS
                    || tts.setPitch(adult ? .96f : 1.28f) != TextToSpeech.SUCCESS
                    || tts.setSpeechRate(adult ? .86f : .94f) != TextToSpeech.SUCCESS) {
                    call.resolve(result("synthesis-error", selected.getName()));
                    return;
                }
                double input = call.getDouble("volume", .85);
                float volume = Double.isNaN(input) || Double.isInfinite(input) ? .85f : (float) Math.min(1, Math.max(0, input));
                Bundle options = new Bundle();
                options.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, volume);
                pending = call;
                pendingId = "pompon-" + ++serial;
                pendingVoice = selected.getName();
                if (tts.speak(text, TextToSpeech.QUEUE_FLUSH, options, pendingId) != TextToSpeech.SUCCESS) {
                    finish(pendingId, "synthesis-error");
                } else {
                    ui.postDelayed(timeout, 90000);
                }
            } catch (RuntimeException e) {
                if (pending == call) finish(pendingId, "synthesis-error");
                else call.resolve(result("synthesis-error", null));
            }
        });
    }

    private void finish(String id, String status) {
        if (id == null || !id.equals(pendingId) || pending == null) return;
        ui.removeCallbacks(timeout);
        PluginCall call = pending;
        String voice = pendingVoice;
        pending = null;
        pendingId = null;
        pendingVoice = null;
        call.resolve(result(status, voice));
    }

    @PluginMethod public void stop(PluginCall call) {
        ui.post(() -> { stopNow(); call.resolve(); });
    }

    private void stopNow() {
        if (pendingId != null) finish(pendingId, "interrupted");
        if (tts != null) {
            try { tts.stop(); } catch (RuntimeException ignored) { }
        }
    }

    @Override protected void handleOnPause() {
        ui.post(this::stopNow);
    }

    @Override protected void handleOnDestroy() {
        ui.post(() -> {
            destroyed = true;
            engineStatus = "engine-unavailable";
            stopNow();
            if (tts != null) {
                try { tts.shutdown(); } catch (RuntimeException ignored) { }
                tts = null;
            }
        });
    }
}
