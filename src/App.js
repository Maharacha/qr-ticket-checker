import React, { useState, useEffect, useRef } from "react";
import { CheckCircle, XCircle } from "lucide-react";
import { Html5Qrcode } from "html5-qrcode";

const allowedQRCodes = {
  "ticket123": true,
  "ticket456": true,
  "ticket789": false,
};

let successSound, errorSound;

if (typeof window !== 'undefined') {
  successSound = new Audio("https://www.soundjay.com/buttons/sounds/button-3.mp3");
  errorSound = new Audio("https://www.soundjay.com/buttons/sounds/button-10.mp3");
}

export default function QRCheckerApp() {
  const [scannedCode, setScannedCode] = useState(null);
  const [isAllowed, setIsAllowed] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const html5QrCodeRef = useRef(null);
  const hasPlayedSoundRef = useRef(false);
  const scanHandledRef = useRef(false);

  const handleScanResult = (decodedText) => {
    if (scanHandledRef.current) return;
    scanHandledRef.current = true;
    console.log("Scanned QR Code:", decodedText);
    const allowed = allowedQRCodes[decodedText] || false;
    setScannedCode(decodedText);
    setIsAllowed(allowed);
    setShowResult(true);
    if (!hasPlayedSoundRef.current) {
      const sound = allowed ? successSound : errorSound;
      if (sound && sound.play) {
        sound.play().catch((err) => console.warn("Sound playback interrupted:", err));
      }
      console.log(allowed ? "Access granted" : "Access denied");
      hasPlayedSoundRef.current = true;
    }
  };

  const startScanner = async () => {
    const scanner = html5QrCodeRef.current;
    if (scanner && !scanner._isScanning) {
      try {
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText) => handleScanResult(decodedText),
          (errorMessage) => console.warn("QR Code no match:", errorMessage)
        );
      } catch (err) {
        console.error("QR Code Scanner start error:", err);
      }
    }
  };

  const stopScanner = async () => {
    const scanner = html5QrCodeRef.current;
    if (scanner) {
      if (scanner._isScanning) {
        try {
          await scanner.stop();
        } catch (err) {
          console.error("Stop failed:", err);
        }
      }
      try {
        await scanner.clear();
      } catch (err) {
        console.error("Clear failed:", err);
      }
    }
  };

  const resetScanner = async () => {
    scanHandledRef.current = false;
    hasPlayedSoundRef.current = false;
    setShowResult(false);
    setScannedCode(null);
    setIsAllowed(null);

    await stopScanner();

    const containerId = "qr-reader-container";
    const html5QrCode = new Html5Qrcode(containerId);
    html5QrCodeRef.current = html5QrCode;

    setTimeout(() => {
      startScanner();
    }, 300);
  };

  useEffect(() => {
    const containerId = "qr-reader-container";
    const html5QrCode = new Html5Qrcode(containerId);
    html5QrCodeRef.current = html5QrCode;
    startScanner();

    return () => {
      stopScanner();
    };
  }, []);

  const containerStyle = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    backgroundColor: '#f3f4f6',
    padding: '1rem'
  };

  const readerContainerStyle = {
    width: '100%',
    maxWidth: '320px',
    marginBottom: '1.5rem',
    borderRadius: '8px',
    overflow: 'hidden',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
    backgroundColor: '#000',
    display: showResult ? 'none' : 'block'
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

  const resultTextStyle = (allowed) => ({
    fontSize: '1.25rem',
    fontWeight: '600',
    marginTop: '0.5rem',
    color: allowed ? '#065f46' : '#991b1b'
  });

  const buttonStyle = {
    padding: '0.5rem 1rem',
    fontSize: '1rem',
    fontWeight: 'bold',
    borderRadius: '8px',
    backgroundColor: '#3b82f6',
    color: 'white',
    border: 'none',
    cursor: 'pointer'
  };

  return (
    <div style={containerStyle}>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1rem' }}>QR Ticket Checker</h1>

      <div style={readerContainerStyle}>
        <div id="qr-reader-container" style={{ width: "100%" }}></div>
      </div>

      {showResult && isAllowed !== null && (
        <>
          <div style={resultContainerStyle(isAllowed)}>
            {isAllowed ? (
              <CheckCircle size={120} color="#10b981" />
            ) : (
              <XCircle size={120} color="#ef4444" />
            )}
            <p style={resultTextStyle(isAllowed)}>
              {isAllowed ? "Entrance Allowed" : "No Entrance"}
            </p>
          </div>
          <button style={buttonStyle} onClick={resetScanner}>Rescan</button>
        </>
      )}
    </div>
  );
}