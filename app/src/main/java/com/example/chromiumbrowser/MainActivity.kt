package com.example.chromiumbrowser

import android.annotation.SuppressLint
import androidx.activity.OnBackPressedCallback
import android.graphics.Bitmap
import android.os.Bundle
import android.view.KeyEvent
import android.view.inputmethod.EditorInfo
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.ImageButton
import android.widget.ProgressBar
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.updatePadding
import java.net.URLEncoder

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var address: EditText
    private lateinit var progress: ProgressBar
    private lateinit var btnBack: ImageButton
    private lateinit var btnForward: ImageButton
    private lateinit var btnReload: ImageButton

    private var loading = false

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        webView = findViewById(R.id.webview)
        address = findViewById(R.id.address)
        progress = findViewById(R.id.progress)
        btnBack = findViewById(R.id.btnBack)
        btnForward = findViewById(R.id.btnForward)
        btnReload = findViewById(R.id.btnReload)

        // Keep the address bar clear of the status bar / notch.
        ViewCompat.setOnApplyWindowInsetsListener(address.rootView) { root, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            root.updatePadding(top = bars.top, bottom = bars.bottom)
            WindowInsetsCompat.CONSUMED
        }

        // Developer tools: open chrome://inspect on a desktop Chrome and attach to this WebView.
        WebView.setWebContentsDebuggingEnabled(true)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            builtInZoomControls = true
            displayZoomControls = false
            loadWithOverviewMode = true
            useWideViewPort = true
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                // Let the WebView handle http(s); hand other schemes (tel:, mailto:, intents) to Android.
                val scheme = request.url.scheme ?: return false
                return if (scheme == "http" || scheme == "https" || scheme == "about") {
                    false
                } else {
                    try {
                        startActivity(android.content.Intent(android.content.Intent.ACTION_VIEW, request.url))
                    } catch (_: Exception) { }
                    true
                }
            }

            override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) {
                loading = true
                address.setText(url)
                updateChrome()
            }

            override fun onPageFinished(view: WebView, url: String?) {
                loading = false
                address.setText(url)
                updateChrome()
            }

            override fun doUpdateVisitedHistory(view: WebView, url: String?, isReload: Boolean) {
                updateChrome()
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView, newProgress: Int) {
                progress.progress = newProgress
                progress.visibility = if (newProgress in 1..99) android.view.View.VISIBLE else android.view.View.GONE
            }

            override fun onReceivedTitle(view: WebView, title: String?) {
                title?.let { setTitle(it) }
            }
        }

        address.setOnEditorActionListener { _, actionId, event ->
            val isEnter = event?.keyCode == KeyEvent.KEYCODE_ENTER && event.action == KeyEvent.ACTION_DOWN
            if (actionId == EditorInfo.IME_ACTION_GO || isEnter) {
                load(address.text.toString())
                address.clearFocus()
                true
            } else {
                false
            }
        }

        btnBack.setOnClickListener { if (webView.canGoBack()) webView.goBack() }
        btnForward.setOnClickListener { if (webView.canGoForward()) webView.goForward() }
        btnReload.setOnClickListener { if (loading) webView.stopLoading() else webView.reload() }
        findViewById<ImageButton>(R.id.btnHome).setOnClickListener { load(HOME) }

        // Restore state on rotation; otherwise open the home page.
        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            load(intent?.dataString ?: HOME)
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) webView.goBack() else finish()
            }
        })

        updateChrome()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onDestroy() {
        webView.stopLoading()
        webView.destroy()
        super.onDestroy()
    }

    private fun load(input: String) {
        val text = input.trim()
        if (text.isEmpty()) return
        webView.loadUrl(toUrl(text))
    }

    private fun updateChrome() {
        btnBack.isEnabled = webView.canGoBack()
        btnForward.isEnabled = webView.canGoForward()
        btnBack.alpha = if (btnBack.isEnabled) 1f else 0.35f
        btnForward.alpha = if (btnForward.isEnabled) 1f else 0.35f
        btnReload.setImageResource(
            if (loading) android.R.drawable.ic_menu_close_clear_cancel else android.R.drawable.ic_menu_rotate
        )
    }

    companion object {
        const val HOME = "https://www.google.com"

        // Turn typed input into a URL, or a search when it does not look like an address.
        fun toUrl(input: String): String {
            val s = input.trim()
            if (Regex("^[a-zA-Z][a-zA-Z0-9+.-]*://").containsMatchIn(s) || s.startsWith("about:")) return s
            if (Regex("^(localhost|\\d{1,3}(\\.\\d{1,3}){3})(:\\d+)?(/|$)").containsMatchIn(s)) return "http://$s"
            if (!s.contains(' ') && s.contains('.')) return "https://$s"
            return "https://www.google.com/search?q=" + URLEncoder.encode(s, "UTF-8")
        }
    }
}
