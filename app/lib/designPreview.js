"use client";

import React from "react";

const renderShapeIcon = (shapeType, fill = "#000000") => {
  switch (shapeType) {
    case "square":
      return (
        <div
          style={{ backgroundColor: fill }}
          className="w-full h-full rounded-none"
        />
      );
    case "circle":
      return (
        <div
          style={{ backgroundColor: fill }}
          className="w-full h-full rounded-full"
        />
      );
    case "triangle":
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
          <polygon points="50,5 95,95 5,95" fill={fill} />
        </svg>
      );
    case "pentagon":
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
          <polygon points="50,6 95,39 78,94 22,94 5,39" fill={fill} />
        </svg>
      );
    case "line":
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
          <line
            x1="18"
            y1="18"
            x2="82"
            y2="82"
            stroke={fill}
            strokeWidth="16"
            strokeLinecap="round"
          />
        </svg>
      );
    case "arrow":
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
          <path
            d="M 12,38 L 56,38 L 56,18 L 92,50 L 56,82 L 56,62 L 12,62 Z"
            fill={fill}
          />
        </svg>
      );
    case "double-arrow":
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
          <path
            d="M 44,18 L 8,50 L 44,82 L 44,62 L 56,62 L 56,82 L 92,50 L 56,18 L 56,38 L 44,38 Z"
            fill={fill}
          />
        </svg>
      );
    case "star":
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
          <polygon
            points="50,5 63,35 95,38 71,60 78,92 50,75 22,92 29,60 5,38 37,35"
            fill={fill}
          />
        </svg>
      );
    case "speech-bubble-round":
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
          <path
            d="M 55,10 C 76,10 93,27 93,48 C 93,69 76,86 55,86 C 46,86 38,83 31,78 L 15,93 L 22,74 C 18,67 17,58 17,48 C 17,27 34,10 55,10 Z"
            fill={fill}
          />
        </svg>
      );
    case "speech-bubble-rect":
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
          <path
            d="M 18,16 L 82,16 C 90,16 95,22 95,30 L 95,66 C 95,74 90,80 82,80 L 38,80 L 22,94 L 25,80 L 18,80 C 10,80 5,74 5,66 L 5,30 C 5,22 10,16 18,16 Z"
            fill={fill}
          />
        </svg>
      );
    case "icon-globe":
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke={fill}
            strokeWidth="8"
          />
          <ellipse
            cx="50"
            cy="50"
            rx="20"
            ry="44"
            fill="none"
            stroke={fill}
            strokeWidth="8"
          />
          <path
            d="M 6 50 L 94 50 M 15 25 L 85 25 M 15 75 L 85 75"
            fill="none"
            stroke={fill}
            strokeWidth="6"
          />
        </svg>
      );
    case "icon-badge":
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke={fill}
            strokeWidth="8"
          />
          <polygon points="25,70 50,45 75,70" fill={fill} />
          <circle cx="35" cy="35" r="8" fill={fill} />
        </svg>
      );
    case "icon-circle":
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <circle cx="50" cy="50" r="48" fill={fill} />
          <polygon points="28,70 50,48 72,70" fill="white" />
          <circle cx="36" cy="36" r="7" fill="white" />
        </svg>
      );
    case "illust-stars":
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <polygon
            points="35,10 42,30 63,33 46,47 51,68 35,56 19,68 24,47 7,33 28,30"
            fill={fill}
          />
          <polygon
            points="75,40 80,52 93,54 83,63 86,76 75,69 64,76 67,63 57,54 70,52"
            fill={fill}
            opacity="0.8"
          />
        </svg>
      );
    case "illust-badge":
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <polygon
            points="50,6 61,20 78,20 83,36 98,44 93,60 100,75 88,86 86,100 69,96 55,100 45,96 28,100 26,86 14,75 21,60 16,44 31,36 36,20 53,20"
            fill={fill}
          />
          <circle cx="57" cy="53" r="28" fill="white" opacity="0.9" />
        </svg>
      );
    case "illust-diamond":
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <polygon points="50,10 88,38 74,90 26,90 12,38" fill={fill} />
          <polygon
            points="50,10 68,38 50,90 32,38"
            fill="white"
            opacity="0.3"
          />
        </svg>
      );
    default:
      return (
        <div
          style={{ backgroundColor: fill }}
          className="w-full h-full rounded-lg shadow-sm"
        />
      );
  }
};

export const getCanvasDimensions = (orientationStr = "", sizeStr = "") => {
  const combined = `${sizeStr || ""} ${orientationStr || ""}`;
  const matches = combined.match(
    /(\d+(?:\.\d+)?)\s*(?:mm|cm)?\s*(?:[xX×*])\s*(\d+(?:\.\d+)?)\s*(?:mm|cm)?/i,
  );

  const isVertical = orientationStr.toLowerCase().includes("vertical");

  if (matches && matches[1] && matches[2]) {
    let w = parseFloat(matches[1]);
    let h = parseFloat(matches[2]);
    if (w > 0 && h > 0) {
      if (isVertical && w > h) {
        const temp = w;
        w = h;
        h = temp;
      }

      const maxDim = 620;
      const aspect = w / h;
      if (w >= h) {
        const calcW = maxDim;
        const calcH = Math.max(200, Math.min(620, Math.round(maxDim / aspect)));
        return { width: `${calcW}px`, height: `${calcH}px` };
      } else {
        const calcH = maxDim;
        const calcW = Math.max(200, Math.min(620, Math.round(maxDim * aspect)));
        return { width: `${calcW}px`, height: `${calcH}px` };
      }
    }
  }

  return isVertical
    ? { width: "360px", height: "620px" }
    : { width: "620px", height: "350px" };
};

export const getBackgroundStyles = (bgValue) => {
  if (!bgValue || bgValue === "transparent") {
    return {
      backgroundColor: "transparent",
      backgroundImage: "none",
    };
  }
  const isImageOrGradient =
    bgValue.startsWith("http") ||
    bgValue.startsWith("/") ||
    bgValue.startsWith("data:image") ||
    bgValue.startsWith("blob:") ||
    bgValue.startsWith("url(") ||
    bgValue.includes("gradient");

  if (isImageOrGradient) {
    const isDirectUrl =
      bgValue.startsWith("http") ||
      bgValue.startsWith("/") ||
      bgValue.startsWith("data:image") ||
      bgValue.startsWith("blob:");
    return {
      backgroundColor: "transparent",
      backgroundImage: isDirectUrl ? `url("${bgValue}")` : bgValue,
      backgroundPosition: "center",
      backgroundSize: "cover",
      backgroundRepeat: "no-repeat",
    };
  }

  return {
    backgroundColor: bgValue,
    backgroundImage: "none",
  };
};

export const renderDesignPreview = (
  elements = [],
  background = "#ffffff",
  corners = "",
  orientation = "",
  size = "",
  maxDim = 150,
) => {
  const mainDim = getCanvasDimensions(orientation, size);
  const mainW = parseFloat(mainDim.width) || 620;
  const mainH = parseFloat(mainDim.height) || 350;

  const isVertical =
    (orientation || "").toLowerCase().includes("vertical") || mainH > mainW;
  const scale = isVertical ? maxDim / mainH : maxDim / mainW;
  const previewW = Math.round(mainW * scale);
  const previewH = Math.round(mainH * scale);

  return (
    <div
      style={{
        width: `${previewW}px`,
        height: `${previewH}px`,
        ...getBackgroundStyles(
          background !== "transparent" ? background : "#ffffff",
        ),
        borderRadius: (corners || "").includes("Rounded")
          ? `${Math.max(8, Math.round(24 * (maxDim / 380)))}px`
          : "0px",
        boxShadow:
          maxDim >= 300
            ? "0 20px 40px -15px rgba(0,0,0,0.15), 0 0 1px 1px rgba(0,0,0,0.05)"
            : "0 4px 10px -2px rgba(0,0,0,0.1)",
      }}
      className={`relative overflow-hidden flex items-center justify-center border border-slate-200/80 transform hover:scale-105 transition-all duration-300 select-none bg-white max-w-[85vw] shrink-0 ${(corners || "").includes("Rounded") ? (maxDim >= 300 ? "rounded-3xl" : "rounded-xl") : "rounded-none"}`}
    >
      {!elements || elements.length === 0
        ? null
        : elements.map((el, idx) => {
            let textShadow = "none";
            let bgColor = "transparent";
            let padding = "0px";
            let borderRadius = "0px";

            if (el.effect === "shadow") {
              const dist =
                (el.shadowDistance !== undefined ? el.shadowDistance : 10) *
                scale;
              const angleRad =
                ((el.shadowAngle !== undefined ? el.shadowAngle : 35) *
                  Math.PI) /
                180;
              const offsetX = Math.round(dist * Math.cos(angleRad));
              const offsetY = Math.round(dist * Math.sin(angleRad));
              const blur =
                (el.shadowBlur !== undefined ? el.shadowBlur : 10) * scale;
              const opacity =
                (el.shadowOpacity !== undefined ? el.shadowOpacity : 40) / 100;
              const hex = el.shadowColor || "#000000";
              const r = parseInt(hex.slice(1, 3) || "00", 16);
              const g = parseInt(hex.slice(3, 5) || "00", 16);
              const b = parseInt(hex.slice(5, 7) || "00", 16);
              textShadow = `${offsetX}px ${offsetY}px ${blur}px rgba(${r}, ${g}, ${b}, ${opacity})`;
            } else if (el.effect === "highlight") {
              const hex = el.highlightColor || "#dbeafe";
              const opacity =
                (el.highlightOpacity !== undefined ? el.highlightOpacity : 80) /
                100;
              const r = parseInt(hex.slice(1, 3) || "db", 16);
              const g = parseInt(hex.slice(3, 5) || "ea", 16);
              const b = parseInt(hex.slice(5, 7) || "fe", 16);
              bgColor = `rgba(${r}, ${g}, ${b}, ${opacity})`;
              padding = `${2 * scale}px ${6 * scale}px`;
              borderRadius = `${4 * scale}px`;
            } else if (el.effect === "glitch") {
              const offset =
                (el.effectIntensity !== undefined ? el.effectIntensity : 4) *
                scale;
              textShadow = `-${offset}px 0px 0px #06b6d4, ${offset}px 0px 0px #ec4899`;
            } else if (el.effect === "echo") {
              const intensity =
                (el.effectIntensity !== undefined ? el.effectIntensity : 4) *
                scale;
              textShadow = `${intensity}px ${intensity}px 0px rgba(0,0,0,0.35), ${intensity * 2}px ${intensity * 2}px 0px rgba(0,0,0,0.2), ${intensity * 3}px ${intensity * 3}px 0px rgba(0,0,0,0.1)`;
            }

            const isCurved = el.textShape === "curve";

            return (
              <div
                key={`preview-el-${el.id || idx}`}
                style={{
                  position: "absolute",
                  left: `${(el.x || 0) * scale}px`,
                  top: `${(el.y || 0) * scale}px`,
                  width: el.width ? `${el.width * scale}px` : "auto",
                  height: el.height ? `${el.height * scale}px` : "auto",
                  zIndex: el.zIndex || 10,
                }}
                className="pointer-events-none break-words leading-tight select-none"
              >
                {el.type === "image" ? (
                  <img
                    src={el.url}
                    alt={el.label || "Image"}
                    className="w-full h-full object-contain rounded-md"
                  />
                ) : el.type === "svg" ? (
                  <div
                    dangerouslySetInnerHTML={{ __html: el.svgContent || "" }}
                    className="w-full h-full flex items-center justify-center [&>svg]:w-full [&>svg]:h-full"
                  />
                ) : el.type === "text" ? (
                  <div
                    style={{
                      fontSize: el.fontSize
                        ? `${Math.max(6, el.fontSize * scale)}px`
                        : "10px",
                      fontFamily: el.fontFamily || "Fira Sans",
                      color: el.color || "#0f172a",
                      fontWeight: el.bold ? "bold" : "normal",
                      fontStyle: el.italic ? "italic" : "normal",
                      textDecoration: el.underline ? "underline" : "none",
                      textAlign: el.align || "left",
                      textTransform: el.textCase || "none",
                      textShadow: textShadow,
                      backgroundColor: bgColor,
                      padding: padding,
                      borderRadius: borderRadius,
                      lineHeight: 1.25,
                      whiteSpace: "pre-wrap",
                      transform: isCurved
                        ? `perspective(400px) rotateX(${el.curveRadius !== undefined ? el.curveRadius : 30}deg)`
                        : "none",
                    }}
                    className="w-full break-words transition-all"
                  >
                    {isCurved ? (
                      <svg
                        viewBox="0 0 300 120"
                        className="w-full h-auto overflow-visible"
                      >
                        <path
                          id={`preview-curve-${el.id || idx}`}
                          d="M 10,90 Q 150,-20 290,90"
                          fill="transparent"
                        />
                        <text
                          fill={el.color || "#0f172a"}
                          style={{
                            fontSize: `${Math.max(6, (el.fontSize || 16) * scale)}px`,
                            fontFamily: el.fontFamily || "Fira Sans",
                            fontWeight: el.bold ? "bold" : "normal",
                            textTransform: el.textCase || "none",
                            textShadow: textShadow,
                          }}
                        >
                          <textPath
                            href={`#preview-curve-${el.id || idx}`}
                            startOffset="50%"
                            textAnchor="middle"
                          >
                            {el.text || "Curve Text"}
                          </textPath>
                        </text>
                      </svg>
                    ) : (
                      el.text || "Text Field"
                    )}
                  </div>
                ) : el.shapeType === "placeholder" ? (
                  <div
                    style={{
                      backgroundColor: el.fill || "#e2e8f0",
                      color: el.color || "#64748b",
                      fontSize: `${Math.max(6, (el.fontSize || 14) * scale)}px`,
                    }}
                    className="w-full h-full rounded-xl flex items-center justify-center text-center font-bold p-2 whitespace-pre-line shadow-inner border border-slate-300/60"
                  >
                    {el.text || "Placeholder"}
                  </div>
                ) : (
                  <div className="w-full h-full flex items-center justify-center [&>svg]:w-full [&>svg]:h-full">
                    {renderShapeIcon(el.shapeType, el.fill || "#000000")}
                  </div>
                )}
              </div>
            );
          })}
    </div>
  );
};
