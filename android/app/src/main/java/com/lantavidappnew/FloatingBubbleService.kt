package com.lantavidappnew

import android.app.*
import android.content.Context
import android.content.Intent
import android.graphics.PixelFormat
import android.os.Build
import android.os.IBinder
import android.util.Log
import android.view.*
import android.widget.ImageView
import androidx.core.app.NotificationCompat

class FloatingBubbleService : Service() {

    private var windowManager: WindowManager? = null
    private var floatingView: View? = null
    private var bubbleImage: ImageView? = null
    private var currentText: String = ""

    companion object {
        private var isRunning = false
        private var instance: FloatingBubbleService? = null
        private const val TAG = "FloatingBubbleService"
        private const val CHANNEL_ID = "bubble_channel"
        private const val NOTIFICATION_ID = 1001

        @JvmStatic
        fun updateText(text: String) {
            Log.d(TAG, "Updating text: $text")
            instance?.let { service ->
                service.currentText = text
                // Send event back to React Native if needed
                FloatingBubbleModule.sendEvent("bubbleTextUpdated", text)
            }
        }

        @JvmStatic
        fun isServiceRunning(): Boolean = isRunning
    }

    override fun onCreate() {
        super.onCreate()
        Log.d(TAG, "Service onCreate - Android ${Build.VERSION.SDK_INT}")
        instance = this
        isRunning = true
        
        createNotificationChannel()
        startForegroundNotification()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Floating Bubble Service",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Service untuk floating bubble"
                setShowBadge(false)
                enableVibration(false)
                setSound(null, null)
            }
            
            val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            manager.createNotificationChannel(channel)
            Log.d(TAG, "Notification channel created")
        }
    }

    private fun startForegroundNotification() {
        val pendingIntentFlags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PendingIntent.FLAG_IMMUTABLE
        } else {
            PendingIntent.FLAG_UPDATE_CURRENT
        }

        val launchIntent = packageManager.getLaunchIntentForPackage(packageName)?.apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        }
        
        val pendingIntent = PendingIntent.getActivity(
            this, 0, launchIntent, pendingIntentFlags
        )

        val notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Floating Bubble Active")
            .setContentText("Tap to return to app")
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setShowWhen(false)
            .build()

        try {
            startForeground(NOTIFICATION_ID, notification)
            Log.d(TAG, "Foreground service started")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to start foreground service", e)
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        Log.d(TAG, "onStartCommand - action: ${intent?.action}")
        
        when (intent?.action) {
            "SHOW_BUBBLE" -> {
                val text = intent.getStringExtra("bubble_text") ?: "Default"
                currentText = text
                
                if (floatingView == null) {
                    createFloatingView()
                } else {
                    Log.d(TAG, "Bubble already visible")
                }
                
                // Android 14 specific handling
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                    Log.d(TAG, "Android 14 detected - using enhanced compatibility mode")
                    handleAndroid14Compatibility()
                }
            }
            "HIDE_BUBBLE" -> {
                hideFloatingView()
            }
            "TEST_CONNECTION" -> {
                Log.d(TAG, "Service connection test successful")
                FloatingBubbleModule.sendEvent("serviceConnectionTest", "SUCCESS")
            }
        }
        
        return START_STICKY
    }

    private fun handleAndroid14Compatibility() {
        // Android 14 specific optimizations
        try {
            // Ensure view is properly attached
            floatingView?.let { view ->
                if (view.parent == null && windowManager != null) {
                    Log.d(TAG, "Re-attaching view for Android 14")
                    createFloatingView()
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "Android 14 compatibility handling failed", e)
        }
    }

    private fun createFloatingView() {
        Log.d(TAG, "Creating floating view")
        
        try {
            // Clean up existing view first
            hideFloatingView()
            
            windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
            val inflater = getSystemService(LAYOUT_INFLATER_SERVICE) as LayoutInflater
            floatingView = inflater.inflate(R.layout.floating_bubble_layout, null)

            bubbleImage = floatingView?.findViewById(R.id.bubble_image)

            // Configure view properties
            floatingView?.apply {
                isClickable = true
                isFocusable = false // Changed for Android 14 compatibility
                isFocusableInTouchMode = false
            }

            // Enhanced layout params for Android 14
            val layoutType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            } else {
                WindowManager.LayoutParams.TYPE_PHONE
            }

            val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                // Android 14 specific flags
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS or
                WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED
            } else {
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS
            }

            val params = WindowManager.LayoutParams(
                WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.WRAP_CONTENT,
                layoutType,
                flags,
                PixelFormat.TRANSLUCENT
            ).apply {
                gravity = Gravity.TOP or Gravity.START
                x = 100
                y = 200
                
                // Android 14 specific params
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                    alpha = 1.0f
                    dimAmount = 0.0f
                }
            }

            // Set touch listeners
            val touchListener = FloatingOnTouchListener(params)
            floatingView?.setOnTouchListener(touchListener)
            
            floatingView?.setOnClickListener {
                Log.d(TAG, "Bubble clicked")
                handleBubbleClick()
            }

            // Add view to window manager
            windowManager?.addView(floatingView, params)
            Log.d(TAG, "Floating view added successfully")
            
            // Send success event
            FloatingBubbleModule.sendEvent("bubbleShown", currentText)
            
        } catch (e: Exception) {
            Log.e(TAG, "Failed to create floating view", e)
            FloatingBubbleModule.sendEvent("bubbleError", "Failed to create view: ${e.message}")
        }
    }

    private fun handleBubbleClick() {
        Log.d(TAG, "Handling bubble click")
        
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                // Android 14 - Show dialog with enhanced compatibility
                showExitConfirmationDialogAndroid14()
            } else {
                // Pre-Android 14
                showExitConfirmationDialog()
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error handling bubble click", e)
            // Fallback - directly open app
            openApp()
        }
    }

    private fun showExitConfirmationDialogAndroid14() {
        try {
            val builder = AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert)
                .setTitle("Buka Aplikasi")
                .setMessage("Apakah Anda ingin membuka aplikasi?")
                .setPositiveButton("Ya") { _, _ ->
                    openApp()
                }
                .setNegativeButton("Tidak") { dialog, _ ->
                    dialog.dismiss()
                }
                .setCancelable(true)

            val dialog = builder.create()
            
            // Android 14 specific dialog configuration
            dialog.window?.let { window ->
                window.setType(WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY)
                window.addFlags(WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE)
                window.clearFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND)
                
                // Additional Android 14 flags
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                    window.addFlags(WindowManager.LayoutParams.FLAG_ALT_FOCUSABLE_IM)
                }
            }
            
            dialog.show()
            Log.d(TAG, "Android 14 dialog shown")
            
        } catch (e: Exception) {
            Log.e(TAG, "Failed to show Android 14 dialog", e)
            openApp() // Fallback
        }
    }

    private fun showExitConfirmationDialog() {
        try {
            val builder = AlertDialog.Builder(this)
                .setTitle("Buka Aplikasi")
                .setMessage("Apakah Anda ingin membuka aplikasi?")
                .setPositiveButton("Ya") { _, _ ->
                    openApp()
                }
                .setNegativeButton("Tidak") { dialog, _ ->
                    dialog.dismiss()
                }

            val dialog = builder.create()
            dialog.window?.setType(
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
                    WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                else
                    WindowManager.LayoutParams.TYPE_PHONE
            )
            dialog.show()
            Log.d(TAG, "Dialog shown")
            
        } catch (e: Exception) {
            Log.e(TAG, "Failed to show dialog", e)
            openApp() // Fallback
        }
    }

    private fun openApp() {
        try {
            val intent = packageManager.getLaunchIntentForPackage(packageName)?.apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            }
            
            intent?.let { 
                startActivity(it)
                Log.d(TAG, "App opened successfully")
                FloatingBubbleModule.sendEvent("appOpened", "success")
            } ?: Log.e(TAG, "Launch intent is null")
            
        } catch (e: Exception) {
            Log.e(TAG, "Failed to open app", e)
            FloatingBubbleModule.sendEvent("appOpenError", e.message ?: "Unknown error")
        }
    }

    private fun hideFloatingView() {
        try {
            floatingView?.let { view ->
                windowManager?.removeView(view)
                Log.d(TAG, "Floating view removed")
            }
            floatingView = null
            bubbleImage = null
            FloatingBubbleModule.sendEvent("bubbleHidden", "success")
        } catch (e: Exception) {
            Log.e(TAG, "Error hiding floating view", e)
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        Log.d(TAG, "Service onDestroy")
        
        hideFloatingView()
        isRunning = false
        instance = null
        
        // Stop foreground service
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE)
        } else {
            @Suppress("DEPRECATION")
            stopForeground(true)
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    inner class FloatingOnTouchListener(private val params: WindowManager.LayoutParams) : View.OnTouchListener {
        private var initialX = 0
        private var initialY = 0
        private var initialTouchX = 0f
        private var initialTouchY = 0f
        private var isClick = true
        private var startTime = 0L

        override fun onTouch(v: View?, event: MotionEvent?): Boolean {
            when (event?.action) {
                MotionEvent.ACTION_DOWN -> {
                    isClick = true
                    startTime = System.currentTimeMillis()
                    initialX = params.x
                    initialY = params.y
                    initialTouchX = event.rawX
                    initialTouchY = event.rawY
                    return true
                }

                MotionEvent.ACTION_MOVE -> {
                    val dx = (event.rawX - initialTouchX).toInt()
                    val dy = (event.rawY - initialTouchY).toInt()
                    
                    // Check if movement is significant enough to cancel click
                    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
                        isClick = false
                    }
                    
                    params.x = initialX + dx
                    params.y = initialY + dy
                    
                    try {
                        windowManager?.updateViewLayout(floatingView, params)
                    } catch (e: Exception) {
                        Log.e(TAG, "Error updating view layout", e)
                    }
                    return true
                }

                MotionEvent.ACTION_UP -> {
                    val endTime = System.currentTimeMillis()
                    val duration = endTime - startTime
                    
                    // Consider it a click if movement was minimal and duration was short
                    if (isClick && duration < 500) {
                        Log.d(TAG, "Touch recognized as click")
                        v?.performClick()
                    }
                    return true
                }
            }
            return false
        }
    }
}