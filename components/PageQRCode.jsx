
"use client";

import { useState, useEffect, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";

export default function PageQRCode() {
  const qrRef = useRef(null);
  const [currentUrl, setCurrentUrl] = useState("");

  // Get current page URL immediately after page loads
  useEffect(() => {
    setCurrentUrl(window.location.href);
  }, []);

  const downloadQR = () => {
    const svg = qrRef.current?.querySelector("svg");
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    const size = 600;
    canvas.width = size;
    canvas.height = size;

    const img = new Image();
    const svgBlob = new Blob([svgData], {
      type: "image/svg+xml;charset=utf-8",
    });

    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, size, size);
      context.drawImage(img, 0, 0, size, size);

      const link = document.createElement("a");
      link.download = "page-qrcode.png";
      link.href = canvas.toDataURL("image/png");
      link.click();

      URL.revokeObjectURL(url);
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      console.error("QR Code download failed");
    };

    img.src = url;
  };

  return (
    <div className="flex flex-col items-center gap-3 p-4 bg-white rounded-xl border shadow-sm">

      <h3 className="font-semibold text-gray-800">
        Scan to Open This Page
      </h3>

      {currentUrl && (
        <>
          <div ref={qrRef} className="p-2 bg-white">
            <QRCodeSVG
              value={currentUrl}
              size={180}
              level="H"
              includeMargin={true}
            />
          </div>

          <button
            onClick={downloadQR}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Download QR Code
          </button>
        </>
      )}

    </div>
  );
}
