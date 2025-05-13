import React, { useState, useEffect, useRef } from "react";
import { CheckCircle, XCircle, Camera, Play } from "lucide-react";
import { Html5Qrcode } from "html5-qrcode";

const allowedQRCodes = {
  "ticket123": true,
  "ticket456": true,
  "ticket789": false,
};

let successSound, errorSound;
let soundsInitialized = false;

const initSounds = () => {
  if (typeof window !== 'undefined' && !soundsInitialized) {
    successSound = new Audio("https://www.soundjay.com/buttons/sounds/button-3.mp3");
    errorSound = new Audio("https://www.soundjay.com/buttons/sounds/button-10.mp3");
    soundsInitialized = true;
  }
  return { successSound, errorSound };
};

export default function QRCheckerApp() {
  const html5QrCodeRef =  useRef(null);
  const [isAllowed, setIsAllowed] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  const handleScanResult = async (decodedText) => {
    console.log("Scanned QR Code:", decodedText);
    const allowed = allowedQRCodes[decodedText] || false;
    setIsAllowed(allowed);
    setShowResult(true);
    await stopScanner(); // Stop the scanner when showing the result
    const { successSound: ss, errorSound: es } = initSounds();
    const sound = allowed ? ss : es;
    if (sound && sound.play) {
      sound.play().catch((err) => console.warn("Sound playback interrupted:", err));
    }
  };

  const startScanner = async () => {
    const scanner = html5QrCodeRef.current;
    try {
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 400, height: 400 } },
        (decodedText) => handleScanResult(decodedText),
        (errorMessage) => console.warn("QR Code no match:", errorMessage)
      );
    } catch (err) {
      console.error("QR Code Scanner start error:", err);
    }
  };

  const stopScanner = async () => {
    const scanner = html5QrCodeRef.current;
    try {
      await scanner.stop();
    } catch (err) {
      console.error("Stop failed:", err);
    }
  };

  const resetScanner = async () => {
    setShowResult(false);
    setIsAllowed(null);
    // Small delay to allow the state to update before restarting the scanner
    await new Promise(resolve => setTimeout(resolve, 100));
    await startScanner(); // Start the scanner again when clicking the camera button
  };

  useEffect(() => {
    if (isInitialized) {
      const containerId = "qr-reader-container";
      const html5QrCode = new Html5Qrcode(containerId);
      html5QrCodeRef.current = html5QrCode;
      startScanner();

      return () => {
        stopScanner();
      };
    }
  }, [isInitialized]);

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

  if (!isInitialized) {
    return (
      <div style={containerStyle}>
        <button 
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
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      {!showResult ? (
        <div style={readerContainerStyle}>
          <div id="qr-reader-container" style={{ width: "100%", height: "100%" }}></div>
        </div>
      ) : (
        <div style={{ textAlign: 'center' }}>
          <div style={resultContainerStyle(isAllowed)}>
            {isAllowed ? (
              <CheckCircle size={150} color="#10b981" />
            ) : (
              <XCircle size={150} color="#ef4444" />
            )}
          </div>
          <Camera 
            size={34} 
            color="#3b82f6" 
            style={{ 
              cursor: 'pointer',
              marginTop: '1rem'
            }} 
            onClick={resetScanner} 
          />
        </div>
      )}
    </div>
  );
}