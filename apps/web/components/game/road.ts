import { CAR_DEPTH, type CruiseEngine, type IconKind, type RoadIcon } from "./engine";

type Context = CanvasRenderingContext2D;
type Point = readonly [number, number];

interface View {
  width: number;
  height: number;
  horizon: number;
  topHalf: number;
  bottomHalf: number;
  scale: number;
}

const COLORS: Record<IconKind, string> = {
  bug: "#ff514a",
  react: "#78c4ef",
  js: "#ffd644",
  code: "#63dfad",
};

const DEMO_TRAFFIC: RoadIcon[] = [
  { kind: "js", lane: 1, depth: 0.34 },
  { kind: "code", lane: 2, depth: 0.44 },
  { kind: "react", lane: 0, depth: 0.53 },
  { kind: "bug", lane: 2, depth: 0.64 },
];

function perspective(depth: number) {
  return Math.pow(depth, 1.38);
}

function halfRoad(view: View, depth: number) {
  return view.topHalf + (view.bottomHalf - view.topHalf) * perspective(depth);
}

function project(view: View, lane: number, depth: number): Point {
  return [
    view.width / 2 + (lane - 1) * halfRoad(view, depth) * 0.65,
    view.horizon + (view.height - view.horizon) * perspective(depth),
  ];
}

function polygon(ctx: Context, first: Point, ...points: Point[]) {
  ctx.beginPath();
  ctx.moveTo(...first);
  for (const point of points) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fill();
}

function line(ctx: Context, start: Point, end: Point) {
  ctx.beginPath();
  ctx.moveTo(...start);
  ctx.lineTo(...end);
  ctx.stroke();
}

function colorStops(gradient: CanvasGradient, stops: Array<[number, string]>) {
  for (const [position, color] of stops) gradient.addColorStop(position, color);
  return gradient;
}

function drawCity(ctx: Context, view: View) {
  const { width, horizon } = view;
  ctx.fillStyle = colorStops(ctx.createLinearGradient(0, 0, 0, horizon), [
    [0, "#050910"], [0.66, "#101e30"], [1, "#20384e"],
  ]);
  ctx.fillRect(0, 0, width, horizon);

  ctx.fillStyle = "#95b6cc40";
  for (let index = 0; index < 26; index += 1) {
    const x = ((index * 83) % 311) / 311 * width;
    const y = ((index * 29) % 107) / 117 * horizon;
    ctx.fillRect(x, y, 1, 1);
  }

  const glowRadius = width * 0.37;
  ctx.fillStyle = colorStops(ctx.createRadialGradient(width / 2, horizon, 0, width / 2, horizon, glowRadius), [
    [0, "#8cc6ef87"], [0.38, "#3683b337"], [1, "#142e3d00"],
  ]);
  ctx.fillRect(0, 0, width, horizon);

  const buildingCount = 39;
  for (let index = 0; index < buildingCount; index += 1) {
    const widthUnit = width / buildingCount;
    const x = widthUnit * index;
    const distanceToVanishingPoint = Math.abs(index / buildingCount - 0.5);
    const buildingWidth = widthUnit * (0.58 + (index % 4) * 0.16);
    const heightFactor = (0.17 + (index * 7 % 19) * 0.019) * (0.62 + distanceToVanishingPoint);
    const top = horizon - horizon * heightFactor;
    ctx.fillStyle = index % 2 ? "#132231" : "#0b1520";
    ctx.fillRect(x, top, buildingWidth, horizon - top);
    if (index % 5 === 0) {
      ctx.fillStyle = index % 10 ? "#078cda" : "#b43840";
      ctx.fillRect(x + 1, top, buildingWidth - 2, 1.4);
    }
    for (let row = top + 5; row < horizon - 5; row += 6) {
      for (let column = 2; column < buildingWidth - 2; column += 4) {
        if ((Math.floor(row) + column + index) % 5 > 2) continue;
        ctx.fillStyle = (index + column) % 4 ? "#8bbde251" : "#267bbd98";
        ctx.fillRect(x + column, row, 1.4, 1.8);
      }
    }
  }
}

function drawRoadSurface(ctx: Context, view: View) {
  const { width, height, horizon, topHalf, bottomHalf } = view;
  const center = width / 2;

  ctx.fillStyle = colorStops(ctx.createLinearGradient(0, horizon, 0, height), [
    [0, "#132535"], [0.32, "#101a23"], [1, "#070c10"],
  ]);
  ctx.fillRect(0, horizon, width, height - horizon);
  ctx.fillStyle = colorStops(ctx.createLinearGradient(0, horizon, 0, height), [
    [0, "#29394b"], [0.37, "#182434"], [1, "#101820"],
  ]);
  polygon(ctx, [center - topHalf, horizon], [center + topHalf, horizon], [center + bottomHalf, height], [center - bottomHalf, height]);

  for (const side of [-1, 1]) {
    const inside = [center + side * topHalf, horizon] as const;
    const outside = [center + side * bottomHalf, height] as const;
    const guardrail = [outside[0] + side * view.scale * 18, height] as const;
    ctx.lineWidth = 11 * view.scale;
    ctx.strokeStyle = "#263b50";
    line(ctx, inside, guardrail);
    ctx.lineWidth = 4 * view.scale;
    ctx.strokeStyle = "#5287ab";
    line(ctx, inside, guardrail);
    ctx.lineWidth = 2.1 * view.scale;
    ctx.strokeStyle = "#b1c2cfbb";
    line(ctx, inside, outside);
  }

  for (let stripe = -16; stripe <= 16; stripe += 1) {
    ctx.strokeStyle = stripe % 3 ? "#94bddd0b" : "#060a0f50";
    ctx.lineWidth = view.scale;
    const fraction = stripe / 17;
    line(ctx, [center + topHalf * fraction, horizon], [center + bottomHalf * fraction, height]);
  }
}

function drawLaneDetails(ctx: Context, view: View, scroll: number) {
  for (let index = 0; index < 11; index += 1) {
    const start = (index / 11 + scroll) % 1;
    const end = Math.min(1, start + 0.022 + start * 0.034);
    ctx.strokeStyle = "#d0dceaab";
    ctx.lineWidth = view.scale * (0.7 + start * 3.8);
    for (const laneEdge of [0.5, 1.5]) {
      line(ctx, project(view, laneEdge, start), project(view, laneEdge, end));
    }
    const startY = project(view, 1, start)[1];
    const endY = project(view, 1, end)[1];
    ctx.strokeStyle = "#57c1ff";
    ctx.lineWidth = view.scale * (1 + start * 3.4);
    ctx.shadowBlur = start * 11 * view.scale;
    ctx.shadowColor = "#2686e5";
    for (const side of [-1, 1]) {
      const startX = view.width / 2 + side * (halfRoad(view, start) + 13 * start * view.scale);
      const endX = view.width / 2 + side * (halfRoad(view, end) + 13 * end * view.scale);
      line(ctx, [startX, startY], [endX, endY]);
    }
    ctx.shadowBlur = 0;
  }
}

function drawIcon(ctx: Context, view: View, icon: RoadIcon) {
  const [x, y] = project(view, icon.lane, icon.depth);
  const scale = view.scale * (0.19 + icon.depth * 1.12);
  const color = COLORS[icon.kind];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = colorStops(ctx.createRadialGradient(0, 12, 1, 0, 12, 29), [[0, `${color}65`], [1, `${color}00`]]);
  ctx.fillRect(-32, -6, 64, 35);
  ctx.shadowColor = color;
  ctx.shadowBlur = 10 * scale;
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = "round";

  switch (icon.kind) {
    case "bug":
      ctx.beginPath();
      ctx.ellipse(0, -21, 15, 18, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (const side of [-1, 1]) {
        line(ctx, [side * 8, -37], [side * 13, -44]);
        for (let leg = 0; leg < 3; leg += 1) {
          line(ctx, [side * 14, -30 + leg * 8], [side * 23, -34 + leg * 11]);
        }
      }
      line(ctx, [0, -29], [0, -4]);
      line(ctx, [-11, -29], [11, -29]);
      break;
    case "react":
      for (let orbit = 0; orbit < 3; orbit += 1) {
        ctx.beginPath();
        ctx.ellipse(0, -22, 24, 9, orbit * Math.PI / 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, -22, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "js":
      ctx.beginPath();
      ctx.roundRect(-20, -44, 40, 40, 3);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#0b0d10";
      ctx.font = "800 22px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("JS", 4, -11);
      break;
    case "code":
      ctx.font = "800 29px monospace";
      ctx.textAlign = "center";
      ctx.fillText("</>", 0, -11);
      break;
  }
  ctx.restore();
}

function drawCar(ctx: Context, view: View, engine: CruiseEngine, still: boolean) {
  const [x, y] = project(view, engine.position, CAR_DEPTH);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(view.scale, view.scale);
  if (!still) ctx.rotate(engine.lean);

  ctx.fillStyle = colorStops(ctx.createRadialGradient(0, 20, 3, 0, 20, 96), [[0, "#bd23365c"], [1, "#bd233600"]]);
  ctx.fillRect(-96, -11, 192, 61);
  ctx.fillStyle = "#05070b";
  ctx.fillRect(-77, -25, 23, 33);
  ctx.fillRect(54, -25, 23, 33);

  ctx.fillStyle = colorStops(ctx.createLinearGradient(0, -83, 0, 9), [
    [0, "#508cc6"], [0.2, "#173b5e"], [0.48, "#26508a"], [0.64, "#092650"], [1, "#030d1c"],
  ]);
  polygon(ctx, [-76, -3], [-77, -31], [-64, -44], [-51, -54], [-41, -77], [-22, -84], [22, -84], [41, -77], [51, -54], [64, -44], [77, -31], [76, -3], [61, 6], [-61, 6]);

  ctx.fillStyle = colorStops(ctx.createLinearGradient(0, -77, 0, -43), [[0, "#10242e"], [0.37, "#152035"], [1, "#060b15"]]);
  polygon(ctx, [-45, -52], [-36, -73], [-22, -77], [22, -77], [36, -73], [45, -52], [32, -46], [-32, -46]);
  ctx.fillStyle = "#264e7c";
  polygon(ctx, [-56, -54], [-70, -55], [-74, -50], [-70, -46], [-59, -46]);
  polygon(ctx, [56, -54], [70, -55], [74, -50], [70, -46], [59, -46]);

  ctx.strokeStyle = "#8cb5e0a8";
  ctx.lineWidth = 1.6;
  line(ctx, [-65, -42], [-47, -52]);
  line(ctx, [65, -42], [47, -52]);
  line(ctx, [-42, -77], [-22, -83]);
  line(ctx, [42, -77], [22, -83]);
  ctx.fillStyle = "#04080d";
  polygon(ctx, [-70, -33], [-40, -26], [40, -26], [70, -33], [65, -17], [47, -16], [-47, -16], [-65, -17]);

  ctx.strokeStyle = "#ff514a";
  ctx.lineWidth = 4.5;
  ctx.lineJoin = "round";
  ctx.shadowColor = "#fb3336";
  ctx.shadowBlur = 11 * view.scale;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 67, -31);
    ctx.lineTo(side * 65, -23);
    ctx.lineTo(side * 35, -23);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;

  ctx.fillStyle = "#090d14";
  polygon(ctx, [-53, -10], [53, -10], [58, 4], [36, 9], [-36, 9], [-58, 4]);
  ctx.fillRect(-18, -18, 36, 8);
  ctx.strokeStyle = "#8f9dab";
  ctx.lineWidth = 1.7;
  for (const exhaust of [-46, -35, 35, 46]) {
    ctx.beginPath();
    ctx.ellipse(exhaust, 2, 5, 3.8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (engine.feedback) {
    const { duration, kind } = engine.feedback;
    const offset = still ? 0 : (0.8 - duration) * 30;
    ctx.globalAlpha = still ? 1 : Math.min(1, duration * 2.1);
    ctx.fillStyle = COLORS[kind];
    ctx.font = "700 20px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(kind === "bug" ? "−1 LIFE" : "+10", 0, -99 - offset);
  }
  ctx.restore();
}

export function createRoadRenderer(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d", { alpha: false });
  const backdrop = document.createElement("canvas");
  const backdropContext = backdrop.getContext("2d", { alpha: false });
  if (!context || !backdropContext) return null;

  let view: View | null = null;
  let pixelRatio = 1;

  return {
    resize() {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      if (!width || !height || (view?.width === width && view.height === height && pixelRatio === ratio)) return;

      pixelRatio = ratio;
      canvas.width = backdrop.width = Math.round(width * ratio);
      canvas.height = backdrop.height = Math.round(height * ratio);
      view = {
        width,
        height,
        horizon: height * (width < height ? 0.28 : 0.325),
        topHalf: Math.min(width * 0.055, height * 0.095),
        bottomHalf: Math.min(width * 0.57, height * 0.83),
        scale: Math.min(width / 850, height / 480),
      };
      backdropContext.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawCity(backdropContext, view);
      drawRoadSurface(backdropContext, view);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    },
    draw(engine: CruiseEngine, still: boolean) {
      if (!view) return;
      context.drawImage(backdrop, 0, 0, view.width, view.height);
      drawLaneDetails(context, view, still ? 0 : engine.roadScroll);
      const traffic = engine.phase === "ready" ? DEMO_TRAFFIC : engine.entities;
      for (let index = traffic.length - 1; index >= 0; index -= 1) drawIcon(context, view, traffic[index]);
      drawCar(context, view, engine, still);
    },
  };
}
