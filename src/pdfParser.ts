import fs from 'fs';
import path from 'path';

export interface ChoiceItem {
  prefNo: number;
  institute: string;
  branch: string;
  city: string;
  rank: string;
  percentile: string;
  category: string;
  choiceCode: string;
}

export interface StudentPreferenceData {
  studentName: string;
  registrationNo: string;
  category: string;
  counselor: string;
  choices: ChoiceItem[];
  pdfFileName: string;
}

/**
 * Formats choice codes: Every choice code with 9 digits (or 9 digits + suffix letter)
 * is automatically formatted with a leading '0' (e.g., 317524610 -> 0317524610).
 */
export function formatChoiceCode(code: string): string {
  if (!code) return '';
  const clean = code.trim();
  // 9 digits only (e.g. 317524610 -> 0317524610)
  if (/^\d{9}$/.test(clean)) {
    return '0' + clean;
  }
  // 9 digits + 1 suffix letter (e.g. 627624550F -> 0627624550F)
  if (/^\d{9}[A-Za-z]$/.test(clean)) {
    return '0' + clean;
  }
  return clean;
}

const KNOWN_BRANCHES = [
  'Computer Science and Engineering(Artificial Intelligence and Machine Learning)',
  'Computer Science and Engineering (Artificial Intelligence)',
  'Computer Science and Engineering(Data Science)',
  'Computer Science and Engineering (Internet of Things and Cyber Security Including Block Chain Technology)',
  'Computer Science and Business Systems',
  'Computer Science and Engineering',
  'Computer Engineering (Software Engineering)',
  'Computer Engineering (RL)',
  'Computer Engineering',
  'Information Technology',
  'Artificial Intelligence (AI) and Data Science',
  'Artificial Intelligence and Machine Learning',
  'Artificial Intelligence and Data Science',
  'Artificial Intelligence',
  'Electronics and Telecommunication Engg',
  'Electronics and Telecommunication Engineering',
  'Electronics and Computer Engineering',
  'Electronics Engineering',
  'Electrical Engineering',
  'Chemical Engineering',
  'Civil Engineering',
  'Mechanical Engineering',
  'Pharmaceuticals Chemistry and Technology',
  'Polymer Engineering and Technology',
  'Surface Coating Technology',
  'Dyestuff Technology'
];

function ensurePdfGlobals() {
  const g = globalThis as any;
  if (typeof g.DOMMatrix === 'undefined') {
    class PolyfillDOMMatrix {
      a = 1; b = 0; c = 0; d = 1; e = 0; f = 0;
      is2D = true;

      constructor(init?: number[] | string | PolyfillDOMMatrix) {
        if (Array.isArray(init)) {
          if (init.length === 6) {
            [this.a, this.b, this.c, this.d, this.e, this.f] = init;
          } else if (init.length >= 16) {
            this.a = init[0]; this.b = init[1];
            this.c = init[4]; this.d = init[5];
            this.e = init[12]; this.f = init[13];
          }
        } else if (typeof init === 'string') {
          const m = init.match(/matrix\(([^)]+)\)/i);
          if (m) {
            const nums = m[1].split(',').map(s => parseFloat(s.trim()));
            if (nums.length === 6 && nums.every(n => !Number.isNaN(n))) {
              [this.a, this.b, this.c, this.d, this.e, this.f] = nums;
            }
          }
        } else if (init && typeof init === 'object') {
          this.a = init.a ?? 1; this.b = init.b ?? 0;
          this.c = init.c ?? 0; this.d = init.d ?? 1;
          this.e = init.e ?? 0; this.f = init.f ?? 0;
        }
      }

      get m11() { return this.a; } set m11(v: number) { this.a = v; }
      get m12() { return this.b; } set m12(v: number) { this.b = v; }
      get m21() { return this.c; } set m21(v: number) { this.c = v; }
      get m22() { return this.d; } set m22(v: number) { this.d = v; }
      get m41() { return this.e; } set m41(v: number) { this.e = v; }
      get m42() { return this.f; } set m42(v: number) { this.f = v; }
      get isIdentity() {
        return this.a === 1 && this.b === 0 && this.c === 0 && this.d === 1 && this.e === 0 && this.f === 0;
      }

      multiply(other?: any) {
        const o = other instanceof PolyfillDOMMatrix ? other : new PolyfillDOMMatrix(other);
        return new PolyfillDOMMatrix([
          this.a * o.a + this.c * o.b,
          this.b * o.a + this.d * o.b,
          this.a * o.c + this.c * o.d,
          this.b * o.c + this.d * o.d,
          this.a * o.e + this.c * o.f + this.e,
          this.b * o.e + this.d * o.f + this.f
        ]);
      }

      multiplySelf(other?: any) {
        const res = this.multiply(other);
        this.a = res.a; this.b = res.b; this.c = res.c; this.d = res.d; this.e = res.e; this.f = res.f;
        return this;
      }

      preMultiplySelf(other?: any) {
        const o = other instanceof PolyfillDOMMatrix ? other : new PolyfillDOMMatrix(other);
        const res = o.multiply(this);
        this.a = res.a; this.b = res.b; this.c = res.c; this.d = res.d; this.e = res.e; this.f = res.f;
        return this;
      }

      translate(tx = 0, ty = 0) {
        return this.multiply([1, 0, 0, 1, tx, ty]);
      }

      translateSelf(tx = 0, ty = 0) {
        return this.multiplySelf([1, 0, 0, 1, tx, ty]);
      }

      scale(sx = 1, sy = sx) {
        return this.multiply([sx, 0, 0, sy, 0, 0]);
      }

      scaleSelf(sx = 1, sy = sx) {
        return this.multiplySelf([sx, 0, 0, sy, 0, 0]);
      }

      rotate(angle = 0) {
        const rad = (angle * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        return this.multiply([cos, sin, -sin, cos, 0, 0]);
      }

      rotateSelf(angle = 0) {
        const rad = (angle * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        return this.multiplySelf([cos, sin, -sin, cos, 0, 0]);
      }

      inverse() {
        const det = this.a * this.d - this.b * this.c;
        if (!det) return new PolyfillDOMMatrix([NaN, NaN, NaN, NaN, NaN, NaN]);
        return new PolyfillDOMMatrix([
          this.d / det,
          -this.b / det,
          -this.c / det,
          this.a / det,
          (this.c * this.f - this.d * this.e) / det,
          (this.b * this.e - this.a * this.f) / det
        ]);
      }

      invertSelf() {
        const inv = this.inverse();
        this.a = inv.a; this.b = inv.b; this.c = inv.c; this.d = inv.d; this.e = inv.e; this.f = inv.f;
        return this;
      }

      transformPoint(pt: { x?: number; y?: number; z?: number; w?: number } = {}) {
        const x = pt.x ?? 0;
        const y = pt.y ?? 0;
        return {
          x: this.a * x + this.c * y + this.e,
          y: this.b * x + this.d * y + this.f,
          z: pt.z ?? 0,
          w: pt.w ?? 1
        };
      }

      toFloat32Array() {
        return new Float32Array([this.a, this.b, 0, 0, this.c, this.d, 0, 0, 0, 0, 1, 0, this.e, this.f, 0, 1]);
      }

      toFloat64Array() {
        return new Float64Array([this.a, this.b, 0, 0, this.c, this.d, 0, 0, 0, 0, 1, 0, this.e, this.f, 0, 1]);
      }

      static fromMatrix(other?: any) { return new PolyfillDOMMatrix(other); }
      static fromFloat32Array(arr: Float32Array) { return new PolyfillDOMMatrix(Array.from(arr)); }
      static fromFloat64Array(arr: Float64Array) { return new PolyfillDOMMatrix(Array.from(arr)); }
    }
    g.DOMMatrix = PolyfillDOMMatrix;
  }
  if (typeof g.ImageData === 'undefined') {
    g.ImageData = class ImageData {
      data: Uint8ClampedArray;
      width: number;
      height: number;
      constructor(data: Uint8ClampedArray | number, width: number, height?: number) {
        if (typeof data === 'number') {
          this.width = data;
          this.height = width;
          this.data = new Uint8ClampedArray(data * width * 4);
        } else {
          this.data = data;
          this.width = width;
          this.height = height ?? (data.length / (width * 4));
        }
      }
    };
  }
  if (typeof g.Path2D === 'undefined') {
    g.Path2D = class Path2D {
      addPath() {}
      closePath() {}
      moveTo() {}
      lineTo() {}
      bezierCurveTo() {}
      quadraticCurveTo() {}
      rect() {}
    };
  }
}

function createCustomPdfParse(dataBuffer: Buffer) {
  ensurePdfGlobals();
  const { PDFParse } = require('pdf-parse');

  class CustomPDFParse extends PDFParse {
    async getPageText(page: any, options: any, total: any) {
      const originalGetTextContent = page.getTextContent;
      page.getTextContent = async function(opt: any) {
        const textContent = await originalGetTextContent.call(page, opt);
        const items = textContent.items || [];
        
        // Sort items: primarily by Y coordinate (descending, top to bottom),
        // and secondarily by X coordinate (ascending, left to right).
        textContent.items = [...items].sort((a: any, b: any) => {
          const yA = a.transform[5];
          const yB = b.transform[5];
          const xA = a.transform[4];
          const xB = b.transform[4];
          
          if (Math.abs(yA - yB) < 3) {
            return xA - xB;
          }
          return yB - yA;
        });
        
        return textContent;
      };
      
      return super.getPageText(page, options, total);
    }
  }

  return new CustomPDFParse({ data: dataBuffer });
}

/**
 * Parses a student preference list PDF file and extracts metadata, Choice Codes, and Branch/Course Names.
 */
export async function parseStudentPdf(filePath: string): Promise<StudentPreferenceData> {
  const dataBuffer = fs.readFileSync(filePath);
  const pdfInstance = createCustomPdfParse(dataBuffer);
  
  // First load document and get page items to extract table data
  const doc = await pdfInstance.load();
  const choices: ChoiceItem[] = [];
  let prefCounter = 1;

  for (let s = 1; s <= doc.numPages; s++) {
    const page = await doc.getPage(s);
    const textContent = await page.getTextContent();
    const viewport = page.getViewport({ scale: 1 });
    
    // Map text items to viewport coordinates
    const items = textContent.items
      .filter((item: any) => item.str && item.str.trim())
      .map((item: any) => {
        const [x, y] = viewport.convertToViewportPoint(item.transform[4], item.transform[5]);
        return {
          str: item.str.trim(),
          x,
          y,
          width: item.width
        };
      });
      
    // Find all choice codes on this page (X: 360 to 435 range)
    const codeItems = items.filter((item: any) => {
      const is9Digit = /^\d{9}$/.test(item.str) || /^\d{9}[A-Za-z]$/.test(item.str);
      const inColRange = item.x >= 360 && item.x <= 435;
      return is9Digit && inColRange;
    });
    
    // Sort choice codes by Y coordinate (top to bottom on page)
    codeItems.sort((a: any, b: any) => a.y - b.y);
    
    // Group all other items by assigning them to the closest choice code row
    const rowGroups = new Map<string, { instItems: any[], branchItems: any[], cityItem: string }>();
    for (const codeItem of codeItems) {
      rowGroups.set(codeItem.str, { instItems: [], branchItems: [], cityItem: '' });
    }
    
    for (const item of items) {
      // Skip header elements or choice code elements
      if (item.str === 'Institute' || item.str === 'CITY' || item.str === 'Branch Code' || item.str === 'BRANCH NAME' || item.str === 'CATEGORY' || item.str === 'Min Rank' || item.str === 'Max Perc') continue;
      
      // Filter by column X ranges
      const isInstName = item.x > 110 && item.x <= 310;
      const isBranchName = item.x > 435 && item.x <= 590;
      const isCity = item.x > 310 && item.x <= 360;
      
      if (!isInstName && !isBranchName && !isCity) continue;
      
      // Find the closest choice code vertically
      let closestCodeItem = null;
      let minDistance = Infinity;
      
      for (const codeItem of codeItems) {
        const dist = Math.abs(item.y - codeItem.y);
        if (dist < minDistance) {
          minDistance = dist;
          closestCodeItem = codeItem;
        }
      }
      
      // If it is within 18 units of the closest choice code, assign it
      if (closestCodeItem && minDistance <= 18) {
        const group = rowGroups.get(closestCodeItem.str)!;
        if (isInstName) {
          group.instItems.push(item);
        } else if (isBranchName) {
          group.branchItems.push(item);
        } else if (isCity) {
          group.cityItem = item.str;
        }
      }
    }
    
    // Build choices in order
    for (const codeItem of codeItems) {
      const group = rowGroups.get(codeItem.str)!;
      
      // Sort and join institute name parts
      group.instItems.sort((a: any, b: any) => {
        if (Math.abs(a.y - b.y) < 3) return a.x - b.x;
        return a.y - b.y;
      });
      const instituteName = group.instItems.map((item: any) => item.str).join(' ').replace(/\s+/g, ' ').trim();
      
      // Sort and join branch name parts
      group.branchItems.sort((a: any, b: any) => {
        if (Math.abs(a.y - b.y) < 3) return a.x - b.x;
        return a.y - b.y;
      });
      const branchName = group.branchItems.map((item: any) => item.str).join(' ').replace(/\s+/g, ' ').trim();
      
      choices.push({
        prefNo: prefCounter++,
        choiceCode: formatChoiceCode(codeItem.str),
        branch: branchName || 'Computer Science and Engineering', // fallback
        institute: instituteName,
        city: group.cityItem,
        rank: '',
        percentile: '',
        category: ''
      });
    }
  }

  // Next, run simple text matching for page metadata (STUDENT NAME, REGISTRATION NO, etc.)
  const pdfResult = await pdfInstance.getText();
  const text: string = pdfResult.text;

  if (choices.length === 0) {
    const textClean = text.replace(/\r/g, '').replace(/\t/g, ' ');
    const choiceCodeMatches = Array.from(textClean.matchAll(/\b(0?\d{8,9}[A-Za-z]?|\d{9,10}[A-Za-z]?)\b/g));
    for (const match of choiceCodeMatches) {
      const rawCode = match[1].trim();
      if (rawCode.length >= 8 && !rawCode.startsWith('2026') && !rawCode.startsWith('+91')) {
        const formattedCode = formatChoiceCode(rawCode);
        const index = match.index || 0;
        const snippet = textClean.substring(Math.max(0, index - 250), index);
        let detectedBranch = 'Computer Science and Engineering'; // Fallback
        for (const branchName of KNOWN_BRANCHES) {
          if (snippet.toLowerCase().includes(branchName.toLowerCase())) {
            detectedBranch = branchName;
            break;
          }
        }
        choices.push({
          prefNo: prefCounter++,
          choiceCode: formattedCode,
          branch: detectedBranch,
          institute: '',
          city: '',
          rank: '',
          percentile: '',
          category: ''
        });
      }
    }
  }
  
  const studentNameMatch = text.match(/STUDENT NAME\s*[\r\n]+\s*([^\r\n]+)/i);
  const regNoMatch = text.match(/REGISTRATION NO\s*[\r\n]+\s*([^\r\n]+)/i);
  const categoryMatch = text.match(/STUDENT CATEGORY\s*[\r\n]+\s*([^\r\n]+)/i);
  const counselorMatch = text.match(/COUNSELOR IN-CHARGE\s*[\r\n]+\s*([^\r\n]+)/i);

  const studentName = studentNameMatch ? studentNameMatch[1].trim() : 'Unknown';
  const registrationNo = regNoMatch ? regNoMatch[1].trim() : 'Unknown';
  const category = categoryMatch ? categoryMatch[1].trim() : 'Unknown';
  const counselor = counselorMatch ? counselorMatch[1].trim() : 'Unknown';

  return {
    studentName,
    registrationNo,
    category,
    counselor,
    choices,
    pdfFileName: path.basename(filePath)
  };
}
