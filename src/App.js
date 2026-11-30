import React, { useState, useEffect, useRef, useCallback } from "react";
import { CheckCircle, XCircle, Camera, Play, Settings } from "lucide-react";
import { Html5Qrcode } from "html5-qrcode";
import "./App.css";

const DEFAULT_RETURN_SECONDS = 5;
const MIN_RETURN_SECONDS = 1;
const MAX_RETURN_SECONDS = 30;
const AUTO_RETURN_KEY = "qr-ticket-checker.auto-return";
const RETURN_DELAY_KEY = "qr-ticket-checker.return-delay-seconds";

const allowedQRCodes = {
  "ticket123": true,
  "ticket456": true,
  "ticket789": false,
};

let successSound, errorSound;
let soundsInitialized = false;

const initSounds = () => {
  if (typeof window !== 'undefined' && !soundsInitialized) {
    successSound = new Audio(`${process.env.PUBLIC_URL}/sounds/success.wav`);
    errorSound = new Audio(`${process.env.PUBLIC_URL}/sounds/error.wav`);
    soundsInitialized = true;
  }
  return { successSound, errorSound };
};

const stopScanner = async (scanner) => {
  try {
    await scanner.stop();
  } catch (err) {
    console.error("Stop failed:", err);
  }
};

const saveSetting = (key, value) => {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // The setting still works for the current session when storage is unavailable.
  }
};

export default function QRCheckerApp() {
  const html5QrCodeRef = useRef(null);
  const scanStopRef = useRef(null);
  const [isAllowed, setIsAllowed] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [autoReturn, setAutoReturn] = useState(() => {
    try {
      return localStorage.getItem(AUTO_RETURN_KEY) !== "false";
    } catch {
      return true;
    }
  });
  const [returnSeconds, setReturnSeconds] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(RETURN_DELAY_KEY));
      if (Number.isInteger(saved) && saved >= MIN_RETURN_SECONDS && saved <= MAX_RETURN_SECONDS) {
        return saved;
      }
    } catch {
      // Fall back to the default when storage is unavailable.
    }
    return DEFAULT_RETURN_SECONDS;
  });
  const returnDelayText = returnSeconds === 1 ? "1 second" : `${returnSeconds} seconds`;

  const startScanner = useCallback(async () => {
    const scanner = html5QrCodeRef.current;
    let scanHandled = false;

    const handleScanResult = async (decodedText) => {
      if (scanHandled || html5QrCodeRef.current !== scanner) return;
      scanHandled = true;

      console.log("Scanned QR Code:", decodedText);
      const allowed = allowedQRCodes[decodedText] || false;
      scanStopRef.current = stopScanner(scanner);
      setIsAllowed(allowed);
      setShowResult(true);
      await scanStopRef.current;

      const { successSound: ss, errorSound: es } = initSounds();
      const sound = allowed ? ss : es;
      if (sound && sound.play) {
        sound.play().catch((err) => console.warn("Sound playback interrupted:", err));
      }
    };

    try {
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 400, height: 400 } },
        handleScanResult,
        (errorMessage) => console.warn("QR Code no match:", errorMessage)
      );
      if (html5QrCodeRef.current !== scanner && scanner.isScanning) {
        await stopScanner(scanner);
      }
    } catch (err) {
      console.error("QR Code Scanner start error:", err);
    }
  }, []);

  const resetScanner = () => {
    setShowResult(false);
    setIsAllowed(null);
  };

  useEffect(() => {
    if (isInitialized) {
      const containerId = "qr-reader-container";
      const html5QrCode = new Html5Qrcode(containerId);
      html5QrCodeRef.current = html5QrCode;
      startScanner();

      return () => {
        html5QrCodeRef.current = null;
        if (!scanStopRef.current && html5QrCode.isScanning) {
          stopScanner(html5QrCode);
        }
      };
    }
  }, [isInitialized, startScanner]);

  useEffect(() => {
    if (showResult || !scanStopRef.current) return;

    let cancelled = false;
    // Give the remounted reader container time to lay out before starting the camera.
    const restartTimer = setTimeout(async () => {
      await scanStopRef.current;
      if (cancelled) return;

      scanStopRef.current = null;
      startScanner();
    }, 100);

    return () => {
      cancelled = true;
      clearTimeout(restartTimer);
    };
  }, [showResult, startScanner]);

  useEffect(() => {
    if (!showResult || !autoReturn) return;

    const timeout = setTimeout(resetScanner, returnSeconds * 1000);
    return () => clearTimeout(timeout);
  }, [showResult, autoReturn, returnSeconds]);

  const handleAutoReturnChange = (event) => {
    const enabled = event.target.checked;
    setAutoReturn(enabled);
    saveSetting(AUTO_RETURN_KEY, enabled);
  };

  const handleReturnDelayChange = (event) => {
    const seconds = event.target.valueAsNumber;
    setReturnSeconds(seconds);
    saveSetting(RETURN_DELAY_KEY, seconds);
  };

  const handleInitialize = () => {
    initSounds();
    setIsInitialized(true);
  };

  const containerStyle = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100vh',
    width: '100vw',
    backgroundColor: '#f3f4f6',
    padding: '1rem'
  };

  const readerContainerStyle = {
    width: '100%',
    height: '100vh',
    marginBottom: '1.5rem',
    borderRadius: '8px',
    overflow: 'hidden',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
    backgroundColor: 'transparent',
    display: 'block'
  };

  const resultContainerStyle = (allowed) => ({
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '1rem',
    borderRadius: '12px',
    boxShadow: '0 4px 10px rgba(0,0,0,0.15)',
    backgroundColor: allowed ? '#d1fae5' : '#fee2e2',
    border: `2px solid ${allowed ? '#10b981' : '#ef4444'}`,
    marginBottom: '1rem'
  });

  return (
    <div style={containerStyle}>
      <div className="scanner-settings">
        <button
          type="button"
          className="scanner-settings-button"
          aria-label="Settings"
          aria-expanded={showSettings}
          aria-controls={showSettings ? "scanner-settings-panel" : undefined}
          onClick={() => setShowSettings(!showSettings)}
        >
          <Settings size={24} />
        </button>
        {showSettings && (
          <div className="scanner-settings-panel" id="scanner-settings-panel">
            <label className="scanner-settings-toggle">
              <input type="checkbox" checked={autoReturn} onChange={handleAutoReturnChange} />
              Auto-return to camera
            </label>
            <div className="scanner-settings-delay">
              <label htmlFor="return-delay">Return delay</label>
              <span aria-hidden="true">{returnDelayText}</span>
              <input
                id="return-delay"
                type="range"
                min={MIN_RETURN_SECONDS}
                max={MAX_RETURN_SECONDS}
                step={1}
                value={returnSeconds}
                aria-valuetext={returnDelayText}
                disabled={!autoReturn}
                onChange={handleReturnDelayChange}
              />
            </div>
          </div>
        )}
      </div>
      {!isInitialized ? (
        <button
          type="button"
          onClick={handleInitialize}
          style={{
            padding: '1rem 2rem',
            fontSize: '1.2rem',
            backgroundColor: '#3b82f6',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}
        >
          <Play size={20} />
          Start Scanner
        </button>
      ) : !showResult ? (
        <div style={readerContainerStyle}>
          <div id="qr-reader-container" style={{ width: "100%", height: "100%" }}></div>
        </div>
      ) : (
        <div style={{ textAlign: 'center' }}>
          <div role="img" aria-label={isAllowed ? "Valid ticket" : "Invalid ticket"} style={resultContainerStyle(isAllowed)}>
            {isAllowed ? (
              <CheckCircle size={150} color="#10b981" />
            ) : (
              <XCircle size={150} color="#ef4444" />
            )}
          </div>
          <button type="button" className="back-to-camera" aria-label="Back to camera" onClick={resetScanner}>
            <Camera size={34} />
          </button>
        </div>
      )}
    </div>
  );
}
