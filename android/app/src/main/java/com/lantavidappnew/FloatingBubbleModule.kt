package com.lantavidappnew

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import android.util.Log

class FloatingBubbleModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {

    companion object {
        private var reactContext: ReactApplicationContext? = null
        private const val MODULE_NAME = "FloatingBubbleModule"
        private const val TAG = "FloatingBubbleModule"

        fun sendEvent(eventName: String, data: String) {
            reactContext?.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                ?.emit(eventName, data)
        }
    }

    init {
        reactContext = context
        Log.d(TAG, "FloatingBubbleModule initialized - Android ${Build.VERSION.SDK_INT}")
    }

    override fun getName(): String = MODULE_NAME

    @ReactMethod
    fun requestPermission(promise: Promise) {
        try {
            Log.d(TAG, "Requesting permission for Android ${Build.VERSION.SDK_INT}")
            
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                if (!Settings.canDrawOverlays(reactApplicationContext)) {
                    val intent = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION).apply {
                        // Android 14 specific handling
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                            // Android 14 (API 34) - Use specific package URI
                            data = Uri.parse("package:${reactApplicationContext.packageName}")
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                            addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP)
                            addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP)
                        } else {
                            // Android 6-13
                            data = Uri.parse("package:${reactApplicationContext.packageName}")
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        }
                    }
                    
                    try {
                        reactApplicationContext.startActivity(intent)
                        // Don't reject immediately, user needs to grant permission
                        promise.resolve("PERMISSION_REQUEST_OPENED")
                    } catch (e: Exception) {
                        Log.e(TAG, "Failed to open permission settings", e)
                        promise.reject("PERMISSION_REQUEST_FAILED", "Cannot open permission settings: ${e.message}")
                    }
                } else {
                    Log.d(TAG, "Permission already granted")
                    promise.resolve("PERMISSION_ALREADY_GRANTED")
                }
            } else {
                Log.d(TAG, "Permission not required for Android < 6.0")
                promise.resolve("PERMISSION_NOT_REQUIRED")
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error in requestPermission", e)
            promise.reject("PERMISSION_ERROR", e.message)
        }
    }

    @ReactMethod
    fun hasPermission(promise: Promise) {
        try {
            val hasPermission = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                val canDraw = Settings.canDrawOverlays(reactApplicationContext)
                Log.d(TAG, "Checking permission - canDrawOverlays: $canDraw")
                canDraw
            } else {
                Log.d(TAG, "Permission check - Android < 6.0, returning true")
                true
            }
            promise.resolve(hasPermission)
        } catch (e: Exception) {
            Log.e(TAG, "Error checking permission", e)
            promise.reject("PERMISSION_CHECK_ERROR", e.message)
        }
    }

    @ReactMethod
    fun showFloatingBubble(text: String, promise: Promise) {
        try {
            Log.d(TAG, "Attempting to show floating bubble with text: $text")
            
            // Check permission first
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(reactApplicationContext)) {
                Log.w(TAG, "No overlay permission granted")
                promise.reject("NO_PERMISSION", "Overlay permission not granted")
                return
            }

            val serviceIntent = Intent(reactApplicationContext, FloatingBubbleService::class.java).apply {
                action = "SHOW_BUBBLE"
                putExtra("bubble_text", text)
                
                // Android 14 specific extras
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                    putExtra("android_version", Build.VERSION.SDK_INT)
                    putExtra("is_android_14", true)
                }
            }

            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    Log.d(TAG, "Starting foreground service for Android ${Build.VERSION.SDK_INT}")
                    reactApplicationContext.startForegroundService(serviceIntent)
                } else {
                    Log.d(TAG, "Starting regular service for Android ${Build.VERSION.SDK_INT}")
                    reactApplicationContext.startService(serviceIntent)
                }
                
                // Add delay for Android 14 to ensure service starts properly
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                    Log.d(TAG, "Android 14 detected - adding startup delay")
                }
                
                promise.resolve("BUBBLE_SHOW_REQUESTED")
            } catch (e: Exception) {
                Log.e(TAG, "Failed to start floating bubble service", e)
                promise.reject("SERVICE_START_ERROR", "Failed to start service: ${e.message}")
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error in showFloatingBubble", e)
            promise.reject("SHOW_BUBBLE_ERROR", e.message)
        }
    }

    @ReactMethod
    fun hideFloatingBubble(promise: Promise) {
        try {
            Log.d(TAG, "Hiding floating bubble")
            
            val serviceIntent = Intent(reactApplicationContext, FloatingBubbleService::class.java).apply {
                action = "HIDE_BUBBLE"
            }
            
            try {
                // Try to send hide command first
                reactApplicationContext.startService(serviceIntent)
                
                // Then stop the service
                val stopIntent = Intent(reactApplicationContext, FloatingBubbleService::class.java)
                reactApplicationContext.stopService(stopIntent)
                
                promise.resolve("BUBBLE_HIDE_REQUESTED")
            } catch (e: Exception) {
                Log.e(TAG, "Error stopping service", e)
                promise.reject("SERVICE_STOP_ERROR", "Failed to stop service: ${e.message}")
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error in hideFloatingBubble", e)
            promise.reject("HIDE_BUBBLE_ERROR", e.message)
        }
    }

    @ReactMethod
    fun updateBubbleText(text: String) {
        try {
            Log.d(TAG, "Updating bubble text: $text")
            
            if (FloatingBubbleService.isServiceRunning()) {
                FloatingBubbleService.updateText(text)
            } else {
                Log.w(TAG, "Service not running, cannot update text")
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error updating bubble text", e)
        }
    }

    @ReactMethod
    fun isBubbleVisible(promise: Promise) {
        try {
            val isVisible = FloatingBubbleService.isServiceRunning()
            Log.d(TAG, "Bubble visibility check: $isVisible")
            promise.resolve(isVisible)
        } catch (e: Exception) {
            Log.e(TAG, "Error checking bubble visibility", e)
            promise.reject("VISIBILITY_CHECK_ERROR", e.message)
        }
    }

    @ReactMethod 
    fun getAndroidVersion(promise: Promise) {
        try {
            promise.resolve(Build.VERSION.SDK_INT)
        } catch (e: Exception) {
            promise.reject("VERSION_ERROR", e.message)
        }
    }

    @ReactMethod
    fun testServiceConnection(promise: Promise) {
        try {
            val serviceIntent = Intent(reactApplicationContext, FloatingBubbleService::class.java).apply {
                action = "TEST_CONNECTION"
            }
            
            reactApplicationContext.startService(serviceIntent)
            promise.resolve("TEST_SERVICE_STARTED")
        } catch (e: Exception) {
            Log.e(TAG, "Service connection test failed", e)
            promise.reject("SERVICE_TEST_ERROR", e.message)
        }
    }
}