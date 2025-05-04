import React, { useState, useEffect, useRef } from "react";
import { CheckCircle, XCircle } from "lucide-react";
import { Html5Qrcode } from "html5-qrcode";

const allowedQRCodes = {
  "ticket123": true,
  "ticket456": true,
  "ticket789": false,
};

const successSound = new Audio("https://www.soundjay.com/buttons/sounds/button-3.mp3");
const errorSound = new Audio("https://www.soundjay.com/buttons/sounds/button-10.mp3");

export default function QRCheckerApp() {
  const [scannedCode, setScannedCode] = useState(null);
  const [isAllowed, setIsAllowed] = useState(null);
  const qrRef = useRef(null);
  const html5QrCodeRef = useRef(null);

  useEffect(() => {
    const html5QrCode = new Html5Qrcode("qr-reader");
    html5QrCodeRef.current = html5QrCode;
    const config = { fps: 10, qrbox: 250 };

    html5QrCode.start(
      { facingMode: "environment" },
      config,
      (decodedText, decodedResult) => {
        if (decodedText !== scannedCode) {
          console.log("Scanned QR Code:", decodedText);
          setScannedCode(decodedText);
          const allowed = allowedQRCodes[decodedText] || false;
          setIsAllowed(allowed);
          if (allowed) {
            successSound.play();
            console.log("Access granted");
          } else {
            errorSound.play();
            console.log("Access denied");
          }
        }
      },
      (errorMessage) => {
        console.warn("QR Code no match:", errorMessage);
      }
    ).catch((err) => console.error("QR Code Scanner start error:", err));

    return () => {
      if (html5QrCodeRef.current && html5QrCodeRef.current._isScanning) {
        html5QrCodeRef.current
          .stop()
          .then(() => {
            html5QrCodeRef.current.clear();
          })
          .catch((err) => console.error("Stop failed:", err));
      }
    };
  }, [scannedCode]);

  return (
    <div className="flex flex-col items-center justify-center h-screen p-4 bg-gray-100">
      <h1 className="text-2xl font-bold mb-4">QR Ticket Checker</h1>

      <div id="qr-reader" className="w-full max-w-xs mb-6" ref={qrRef}></div>

      {isAllowed !== null && (
        <div className="flex flex-col items-center">
          {isAllowed ? (
            <CheckCircle size={120} className="text-green-500" />
          ) : (
            <XCircle size={120} className="text-red-500" />
          )}
          <p className="text-lg mt-2">
            {isAllowed ? "Entrance Allowed" : "No Entrance"}
          </p>
        </div>
      )}
    </div>
  );
}
