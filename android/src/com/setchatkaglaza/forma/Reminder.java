package com.setchatkaglaza.forma;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.Calendar;

/** Напоминания о тренировках: AlarmManager -> уведомление. Переживает перезагрузку телефона. */
public class Reminder extends BroadcastReceiver {
    static final String CH = "workouts";

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("remind", Context.MODE_PRIVATE); }

    static void save(Context c, String json) { prefs(c).edit().putString("cfg", json).apply(); schedule(c); }

    static PendingIntent pi(Context c) {
        Intent i = new Intent(c, Reminder.class).setAction("com.setchatkaglaza.forma.REMIND");
        return PendingIntent.getBroadcast(c, 7, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** ставит будильник на ближайший выбранный день и время */
    static void schedule(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        am.cancel(pi(c));
        try {
            JSONObject o = new JSONObject(prefs(c).getString("cfg", "{}"));
            if (!o.optBoolean("on")) return;
            JSONArray d = o.optJSONArray("days"); if (d == null || d.length() == 0) return;
            boolean[] day = new boolean[7];
            for (int i = 0; i < d.length(); i++) day[d.getInt(i) % 7] = true; // 0 = воскресенье, 1 = понедельник
            String[] t = o.optString("t", "19:00").split(":");
            int h = Integer.parseInt(t[0]), m = Integer.parseInt(t[1]);
            Calendar now = Calendar.getInstance();
            for (int k = 0; k < 8; k++) {
                Calendar x = Calendar.getInstance();
                x.add(Calendar.DAY_OF_YEAR, k); x.set(Calendar.HOUR_OF_DAY, h); x.set(Calendar.MINUTE, m); x.set(Calendar.SECOND, 0); x.set(Calendar.MILLISECOND, 0);
                if (x.getTimeInMillis() <= now.getTimeInMillis() + 30000) continue;
                if (!day[x.get(Calendar.DAY_OF_WEEK) - 1]) continue;
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, x.getTimeInMillis(), pi(c));
                return;
            }
        } catch (Exception ignored) { }
    }

    @Override
    public void onReceive(Context c, Intent in) {
        String a = in.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(a) || "android.intent.action.MY_PACKAGE_REPLACED".equals(a)) { schedule(c); return; }
        try {
            JSONObject o = new JSONObject(prefs(c).getString("cfg", "{}"));
            if (!o.optBoolean("on")) return;
            JSONArray msgs = o.optJSONArray("msgs");
            String text = msgs != null && msgs.length() > 0 ? msgs.getString((int) (Math.random() * msgs.length())) : "Пора на тренировку!";
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            NotificationChannel ch = new NotificationChannel(CH, "Тренировки", NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription("Напоминания о тренировках по расписанию"); ch.enableLights(true); ch.setLightColor(Color.parseColor("#ec4899"));
            nm.createNotificationChannel(ch);
            Intent open = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent op = PendingIntent.getActivity(c, 8, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            Notification n = new Notification.Builder(c, CH).setSmallIcon(R.drawable.ic_stat).setColor(Color.parseColor("#8b5cf6"))
                .setContentTitle("SetchatkaSport").setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text))
                .setContentIntent(op).setAutoCancel(true).build();
            nm.notify(1, n);
        } catch (Exception ignored) { }
        schedule(c);
    }
}
