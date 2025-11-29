const circleEl = document.getElementById("intensity-circle");
const textEl = document.getElementById("intensity-text");
const logoImgEl = document.getElementById("logo-img");
const thcImgEl = document.getElementById("thc-type-img");
const intensitySvgContainer = document.getElementById("intensity-svg-container");

const spreadsheetID = "1E4QbQB5j7vNQx3M-iEoj70JUjPDOLVvH1qyrdtxfmw8";
const tabName = "Sheet1";
const opensheet_uri = `https://opensheet.elk.sh/${spreadsheetID}/${tabName}`;

console.log("Using OpenSheet URL:", opensheet_uri);

function fetchAndUpdate() {
  fetch(opensheet_uri)
    .then(function (response) {
      return response.json();
    })
    .then(function (data) {
      console.log("Sheet data:", data);

      if (!data || !data.length) {
        console.warn("No rows returned from sheet");
        return;
      }

      const row = data[0];
      applyRowToBadge(row);
    })
    .catch(function (err) {
      console.log("Something went wrong!", err);
    });
}

fetchAndUpdate();

setInterval(fetchAndUpdate, 3000);

function applyRowToBadge(row) {
  if (!row) return;

  const rawText = row.TEXT || "";
  textEl.innerHTML = formatBadgeText(rawText);

  const moodColorMap = {
    CREATIVE: "#a44cff",
    RELAXED: "#7BC9A7",
    ENERGETIC: "#FF6B1A",
    HAPPY: "#FFD53A",
    UPLIFTED: "#5AC8FA",
    SLEEPY: "#2D3A66",
    FOCUSED: "#187B89",
  };

  const moodOrder = [
    "CREATIVE",
    "RELAXED",
    "ENERGETIC",
    "HAPPY",
    "UPLIFTED",
    "SLEEPY",
    "FOCUSED",
  ];

  const moodColors = [];
  moodOrder.forEach(function (moodKey) {
    const value = row[moodKey];
    if (value && String(value).trim() !== "") {
      moodColors.push(moodColorMap[moodKey]);
    }
  });

  const baseColors = moodColors.length ? moodColors : ["#cccccc"];

  let intensity = parseInt(row.INTENSITY, 10);
  if (isNaN(intensity)) intensity = 1;
  intensity = Math.min(Math.max(intensity, 1), 10);

  applyGradient(circleEl, baseColors, intensity);

  const thcType = (row.THC_TYPE || "HYBRID").toUpperCase().trim();
  
  const useWhite = shouldUseWhiteSVGs(baseColors);
  const svgColor = useWhite ? "WHITE" : "BLACK";
  
  logoImgEl.src = `LOGO-SVG/LOGO-${svgColor}.svg`;
  thcImgEl.src = `THC-TYPE/${thcType}-${svgColor}.svg`;
  thcImgEl.alt = thcType + " type";
  
  textEl.style.color = useWhite ? "#ffffff" : "#000000";
  
  loadIntensitySvg(svgColor, intensity);
}

function formatBadgeText(text) {
  const trimmed = (text || "").trim();
  if (!trimmed) return "";

  const words = trimmed.split(/\s+/);

  if (words.length === 1) {
    return trimmed;
  }

  const first = words[0];
  const rest = words.slice(1).join(" ");
  return `${first}<br>${rest}`;
}

function applyGradient(targetEl, moodColors, intensity) {
  if (!targetEl || !moodColors.length) return;

  const colorStops = [];
  const patternSize = 100 / intensity;
  
  colorStops.push(`${moodColors[0]} 0%`);
  
  for (let rep = 0; rep < intensity; rep++) {
    const repStart = rep * patternSize;
    const colorStep = patternSize / moodColors.length;
    
    for (let i = 0; i < moodColors.length; i++) {
      const color = moodColors[i];
      const position = repStart + colorStep * (i + 1);
      
      if (position <= 100) {
        colorStops.push(`${color} ${position.toFixed(2)}%`);
      }
    }
  }
  
  const lastStop = colorStops[colorStops.length - 1];
  if (!lastStop || !lastStop.includes('100%')) {
    colorStops.push(`${moodColors[moodColors.length - 1]} 100%`);
  }

  const gradient = `radial-gradient(circle, ${colorStops.join(", ")})`;
  targetEl.style.backgroundImage = gradient;
  targetEl.style.backgroundSize = "";
}

function getLuminance(hex) {
  hex = hex.replace("#", "");
  
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  
  return luminance;
}

function shouldUseWhiteSVGs(moodColors) {
  if (!moodColors || moodColors.length === 0) {
    return false;
  }
  
  const luminances = moodColors.map(function (color) {
    return getLuminance(color);
  });
  
  const sum = luminances.reduce(function (acc, lum) {
    return acc + lum;
  }, 0);
  const avgLuminance = sum / luminances.length;
  
  return avgLuminance < 0.5;
}

function loadIntensitySvg(svgColor, intensity) {
  if (!intensitySvgContainer) return;
  
  const svgPath = `INTENSITY-SVG/INTENSITY-${svgColor}_1.svg`;
  
  fetch(svgPath)
    .then(function (response) {
      return response.text();
    })
    .then(function (svgContent) {
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = svgContent;
      const svg = tempDiv.querySelector("svg");
      
      if (svg) {
        const allPaths = svg.querySelectorAll("path");
        let starCount = 0;
        
        allPaths.forEach(function (path) {
          if (!path.classList.contains("cls-2") && starCount < 10) {
            path.classList.add("intensity-star");
            starCount++;
          }
        });
        
        intensitySvgContainer.innerHTML = tempDiv.innerHTML;
      } else {
        intensitySvgContainer.innerHTML = svgContent;
      }
      
      setTimeout(function () {
        applyStarOpacity(intensity);
      }, 10);
    })
    .catch(function (err) {
      console.log("Error loading intensity SVG:", err);
    });
}

function applyStarOpacity(intensity) {
  const starEls = document.querySelectorAll("#intensity-svg-container .intensity-star");
  if (!starEls || starEls.length === 0) {
    const allPaths = document.querySelectorAll("#intensity-svg-container path");
    const starsArray = [];
    
    allPaths.forEach(function (path) {
      if (!path.classList.contains("cls-2") && starsArray.length < 10) {
        starsArray.push(path);
      }
    });
    
    if (starsArray.length === 0) return;
    
    starsArray.reverse();
    
    starsArray.forEach(function (star, index) {
      if (index < intensity) {
        star.style.opacity = "1";
      } else {
        star.style.opacity = "0.3";
      }
    });
    return;
  }

  const starsArray = Array.from(starEls).reverse();

  starsArray.forEach(function (star, index) {
    if (index < intensity) {
      star.style.opacity = "1";
    } else {
      star.style.opacity = "0.3";
    }
  });
}

