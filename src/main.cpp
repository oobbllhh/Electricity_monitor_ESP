#include <Arduino.h>

#if defined(ESP32)
  #include <WiFi.h>
  #include <HTTPClient.h>
  #include <WiFiClientSecure.h>
#elif defined(ESP8266)
  #include <ESP8266WiFi.h>
  #include <ESP8266HTTPClient.h>
  #include <WiFiClientSecure.h>
#endif

#include <time.h>
#include "secret.h"

#if defined(ARDUINO_ESP32C3_DEV)
  const uint8_t LED = 8; 
#else
  const uint8_t LED = 2; 
#endif

unsigned long global_boot_time = 0;

//! Получение времени
unsigned long get_now()
{
    time_t now = time(nullptr);
    if (now < 1000000) //! Если время не синхронизировано (меньше 1970г)
        return 0;
    return (unsigned long)now;
}

void ConnectWiFi()
{
    pinMode(LED, OUTPUT);
    if (WiFi.getAutoConnect() != true)
    {
        WiFi.setAutoConnect(true);
        WiFi.setAutoReconnect(true);
    }
    WiFi.mode(WIFI_STA);
    WiFi.begin(WIFI_SSID, WIFI_PASS);
    
    bool led_state = LOW;
    while (WiFi.status() != WL_CONNECTED)
    {
        delay(200);
        Serial.print(".");
        digitalWrite(LED, led_state);
        led_state = !led_state;
    }
    digitalWrite(LED, LOW);

    Serial.print("\nConnected, IP address: ");
    Serial.println(WiFi.localIP());
}

void setup()
{
    Serial.begin(115200);
    delay(3000); //! для раздупления Serial

    Serial.println("\n--- STARTING ---");
    ConnectWiFi();

    //! NTP Синхронизация
    configTime(0, 0, "pool.ntp.org", "time.nist.gov");
    Serial.println("NTP Syncing time...");

    do
    {
        delay(500);
        global_boot_time = get_now() - (millis() / 1000);
    } while (global_boot_time < 1750000000 || global_boot_time > 1900000000); //! на всякий

    Serial.printf("Boot Time: %lu\n", global_boot_time);
}

void loop()
{
    if (WiFi.status() == WL_CONNECTED)
    {
        WiFiClientSecure client;
        client.setInsecure(); //! Для Google Scripts

        HTTPClient http;
        http.setTimeout(15000); 

        Serial.print("Sending Heartbeat...");

        if (http.begin(client, SCRIPT_URL))
        {
            http.addHeader("Content-Type", "application/json");
            http.setFollowRedirects(HTTPC_STRICT_FOLLOW_REDIRECTS);

            String jsonPayload = "{\"boot_time\":" + String(global_boot_time) + "}";
            
            int httpCode = http.POST(jsonPayload);
            Serial.printf(" Payload: %s ", jsonPayload.c_str());

            if (httpCode > 0)
            {
                Serial.printf(" Done! Code: %d\n", httpCode);
            }
            else
            {
                Serial.printf(" Failed! Error: %s\n", http.errorToString(httpCode).c_str());
            }
            http.end();
        }
    }
    else
    {
        Serial.println("WiFi Lost connection...");
        ConnectWiFi();
    }

    Serial.println("Waiting 60s...");
    delay(60000);
}