import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing, PanResponder, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { palette } from "../theme/palette";
import { BrandMark, BrandWordmark } from "../components/Brand";
import { CompassIcon, LocationIcon, LockIcon, MessageIcon } from "../components/Icons";
import { AtmoBackground, useReduceMotion } from "../components/GlassUI";
import EditorialQuote from "../components/EditorialQuote";
import { useSignedOutEntry } from "../native/session";
import { Box, Label, Touch } from "../native/UI";
import { ui } from "../theme/styles";
import { useI18n } from "../i18n";
import type { NavigateFn } from "../types";

interface Props {
  navigate: NavigateFn;
}

interface IntroSlide {
  id: string;
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  body: string;
}

const SLIDES: IntroSlide[] = [
  {
    id: "circle",
    eyebrow: "01 · SEÇKİN ÇEVRE",
    titleLine1: "Her kapı",
    titleLine2: "herkese açılmaz.",
    body: "Her üye referans puanıyla yerini korur — puanı düşen çemberin dışında kalır. Yalnızca seçkin ve güvenilir bir çevre.",
  },
  {
    id: "radar",
    eyebrow: "02 · CANLI KEŞİF",
    titleLine1: "Yakınındaki anlar",
    titleLine2: "seni bekliyor.",
    body: "Haritada canlı etkinlikleri keşfet, kendi planını kur ya da müsaitliğini paylaş — davet sana gelsin.",
  },
  {
    id: "rooms",
    eyebrow: "03 · KAPALI ODALAR",
    titleLine1: "Sadece orada",
    titleLine2: "olanların bildiği.",
    body: "Her etkinliğin kendine özel sohbet odasında tanış, birlikte planla, gerçek bağlar kur.",
  },
];

function CircleArtwork({ orbit, breathe }: { orbit: Animated.Value; breathe: Animated.Value }) {
  const spin = orbit.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  const counterSpin = orbit.interpolate({ inputRange: [0, 1], outputRange: ["360deg", "0deg"] });
  const scale = breathe.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1.05] });
  const haloOpacity = breathe.interpolate({ inputRange: [0, 1], outputRange: [0.22, 0.48] });

  return (
    <View style={s.artStage} pointerEvents="none">
      <Animated.View style={[s.ambientGlow, { opacity: haloOpacity, transform: [{ scale }] }]} />
      <Animated.View style={[s.orbitOuter, { transform: [{ rotate: spin }] }]}>
        <View style={[s.orbitNode, s.nodeTop]}>
          <LockIcon size={12} strokeWidth={1.9} style={{ color: palette.accent }} />
        </View>
        <View style={[s.orbitNode, s.nodeBottomLeft]}>
          <CompassIcon size={12} strokeWidth={1.9} style={{ color: "#c7ceff" }} />
        </View>
        <View style={[s.orbitDot, s.dotRight]} />
      </Animated.View>
      <Animated.View style={[s.orbitInner, { transform: [{ rotate: counterSpin }] }]}>
        <View style={[s.orbitDot, s.dotInnerTop]} />
      </Animated.View>
      <Animated.View style={[s.coreSeal, { transform: [{ scale }] }]}>
        <LinearGradient
          colors={["rgba(130,145,255,0.28)", "rgba(146,125,255,0.08)", "rgba(11,13,31,0.45)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <BrandMark size={34} />
      </Animated.View>
    </View>
  );
}

function RadarArtwork({ pulse, floatVal }: { pulse: Animated.Value; floatVal: Animated.Value }) {
  const waveScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.52, 1.22] });
  const waveOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] });
  const wave2Scale = pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.88, 1.22, 0.52] });
  const wave2Opacity = pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.25, 0, 0.48] });
  const driftA = floatVal.interpolate({ inputRange: [0, 1], outputRange: [-4, 4] });
  const driftB = floatVal.interpolate({ inputRange: [0, 1], outputRange: [4, -4] });

  return (
    <View style={s.artStage} pointerEvents="none">
      <View style={s.radarDish}>
        <LinearGradient
          colors={["rgba(105,120,255,0.18)", "rgba(11,13,31,0.15)"]}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.8, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={s.radarCrossH} />
        <View style={s.radarCrossV} />
      </View>
      <Animated.View style={[s.radarWave, { opacity: waveOpacity, transform: [{ scale: waveScale }] }]} />
      <Animated.View style={[s.radarWave, { opacity: wave2Opacity, transform: [{ scale: wave2Scale }] }]} />
      <View style={s.radarCoreDot} />

      <Animated.View style={[s.beaconPill, s.beaconTopRight, { transform: [{ translateY: driftA }] }]}>
        <View style={s.beaconLiveDot} />
        <LocationIcon size={12} strokeWidth={1.9} style={{ color: "#c7ceff" }} />
      </Animated.View>
      <Animated.View style={[s.beaconPill, s.beaconBottomLeft, { transform: [{ translateY: driftB }] }]}>
        <View style={[s.beaconLiveDot, { backgroundColor: palette.violet }]} />
        <CompassIcon size={12} strokeWidth={1.9} style={{ color: palette.accent }} />
      </Animated.View>
    </View>
  );
}

function RoomsArtwork({ floatVal, breathe }: { floatVal: Animated.Value; breathe: Animated.Value }) {
  const cardFrontY = floatVal.interpolate({ inputRange: [0, 1], outputRange: [-4, 4] });
  const cardBackY = floatVal.interpolate({ inputRange: [0, 1], outputRange: [4, -4] });
  const glowOpacity = breathe.interpolate({ inputRange: [0, 1], outputRange: [0.2, 0.45] });

  return (
    <View style={s.artStage} pointerEvents="none">
      <Animated.View style={[s.ambientGlow, { backgroundColor: "rgba(146,125,255,0.22)", opacity: glowOpacity }]} />
      <Animated.View style={[s.roomCardBack, { transform: [{ rotate: "-7deg" }, { translateY: cardBackY }] }]}>
        <View style={s.roomBarShort} />
        <View style={s.roomBarMid} />
      </Animated.View>
      <Animated.View style={[s.roomCardFront, { transform: [{ translateY: cardFrontY }] }]}>
        <LinearGradient
          colors={["rgba(155,168,255,0.20)", "rgba(146,125,255,0.08)", "rgba(11,13,31,0.52)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={s.roomHeader}>
          <View style={s.roomIconBadge}>
            <MessageIcon size={14} strokeWidth={1.9} style={{ color: "#c7ceff" }} />
          </View>
          <View style={s.roomAvatars}>
            <View style={[s.miniOrb, { backgroundColor: "#6978ff" }]} />
            <View style={[s.miniOrb, s.miniOrbOverlap, { backgroundColor: "#927dff" }]} />
            <View style={[s.miniOrb, s.miniOrbOverlap, { backgroundColor: "#c7ceff" }]} />
          </View>
        </View>
        <View style={s.roomLinePrimary} />
        <View style={s.roomLineSecondary} />
      </Animated.View>
    </View>
  );
}

export default function WelcomeScreen({ navigate }: Props) {
  const { t, lang, setPreference } = useI18n();
  const checkingSession = useSignedOutEntry(navigate);
  const reduceMotion = useReduceMotion();
  const insets = useSafeAreaInsets();

  const [activeIndex, setActiveIndex] = useState(0);
  const activeRef = useRef(0);
  const transitioning = useRef(false);
  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  // Smooth dissolve transition values: opacity + subtle scale + gentle vertical drift
  const stageOpacity = useRef(new Animated.Value(1)).current;
  const stageScale = useRef(new Animated.Value(1)).current;
  const stageShift = useRef(new Animated.Value(0)).current;

  const orbit = useRef(new Animated.Value(0)).current;
  const breathe = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const floatVal = useRef(new Animated.Value(0)).current;

  const clearAutoTimer = useCallback(() => {
    if (autoTimerRef.current) {
      clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
  }, []);

  const transitionToSlide = useCallback(
    (targetIndex: number) => {
      const clamped = ((targetIndex % SLIDES.length) + SLIDES.length) % SLIDES.length;
      if (clamped === activeRef.current || transitioning.current) return;

      const isNodeHost = typeof process !== "undefined" && Boolean(process.versions?.node);
      if (reduceMotion || isNodeHost) {
        activeRef.current = clamped;
        setActiveIndex(clamped);
        return;
      }

      transitioning.current = true;
      // Dissolve out gently (ease-in-out fade + subtle shrink & upward drift)
      Animated.timing(stageOpacity, {
        toValue: 0,
        duration: 280,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!mountedRef.current || !finished) {
          transitioning.current = false;
          return;
        }
        activeRef.current = clamped;
        setActiveIndex(clamped);
        stageScale.setValue(0.96);
        stageShift.setValue(10);

        // Materialize in smoothly (ease-in-out fade + restore scale & position)
        Animated.timing(stageOpacity, {
          toValue: 1,
          duration: 460,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }).start(() => {
          transitioning.current = false;
        });
        Animated.timing(stageScale, {
          toValue: 1,
          duration: 500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start();
        Animated.timing(stageShift, {
          toValue: 0,
          duration: 500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start();
      });
      Animated.timing(stageScale, {
        toValue: 0.97,
        duration: 280,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }).start();
      Animated.timing(stageShift, {
        toValue: -8,
        duration: 280,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }).start();
    },
    [reduceMotion, stageOpacity, stageScale, stageShift]
  );

  // Continuous auto-rotation: starts immediately once Welcome is visible and resets cleanly after manual swipe/tap.
  const scheduleNextSlide = useCallback(() => {
    clearAutoTimer();
    const isNodeHost = typeof process !== "undefined" && Boolean(process.versions?.node);
    if (checkingSession || isNodeHost) return;
    autoTimerRef.current = setTimeout(() => {
      if (!mountedRef.current) return;
      transitionToSlide(activeRef.current + 1);
      scheduleNextSlide();
    }, 4200);
  }, [checkingSession, clearAutoTimer, transitionToSlide]);

  const goManual = useCallback(
    (targetIndex: number) => {
      transitionToSlide(targetIndex);
      scheduleNextSlide();
    },
    [scheduleNextSlide, transitionToSlide]
  );

  const goManualRef = useRef(goManual);
  goManualRef.current = goManual;

  // Swipe left/right triggers the dissolve transition (no horizontal carousel sliding).
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_evt, gesture) =>
        Math.abs(gesture.dx) > 18 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.2,
      onPanResponderRelease: (_evt, gesture) => {
        if (gesture.dx < -32) {
          goManualRef.current(activeRef.current + 1);
        } else if (gesture.dx > 32) {
          goManualRef.current(activeRef.current - 1);
        }
      },
    })
  ).current;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearAutoTimer();
    };
  }, [clearAutoTimer]);

  useEffect(() => {
    const isNodeHost = typeof process !== "undefined" && Boolean(process.versions?.node);
    if (checkingSession || reduceMotion || isNodeHost || typeof Animated.loop !== "function") return;

    orbit.setValue(0);
    breathe.setValue(0);
    pulse.setValue(0);
    floatVal.setValue(0);

    const orbitAnim = Animated.loop(
      Animated.timing(orbit, { toValue: 1, duration: 18000, easing: Easing.linear, useNativeDriver: true })
    );
    const breatheAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(breathe, { toValue: 0, duration: 2400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    const pulseAnim = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 2800, easing: Easing.out(Easing.quad), useNativeDriver: true })
    );
    const floatAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(floatVal, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(floatVal, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );

    orbitAnim.start();
    breatheAnim.start();
    pulseAnim.start();
    floatAnim.start();
    return () => {
      orbitAnim.stop();
      breatheAnim.stop();
      pulseAnim.stop();
      floatAnim.stop();
    };
  }, [checkingSession, orbit, breathe, pulse, floatVal, reduceMotion]);

  // Start the continuous slide loop as soon as the screen is visible.
  useEffect(() => {
    scheduleNextSlide();
    return clearAutoTimer;
  }, [scheduleNextSlide, clearAutoTimer]);

  if (checkingSession) return null;

  const slide = SLIDES[activeIndex];

  return (
    <Box style={[ui.fixed, ui.inset0, ui.bg06060e, ui.flex, ui.flexCol, ui.overflowHidden]}>
      <AtmoBackground variant="violet" />

      {/* Subtle vertical light rays matching Ewent's signature backdrop */}
      <Box pointerEvents="none" style={[ui.fixed, ui.inset0, ui.overflowHidden]}>
        <Box
          style={[
            ui.fixed,
            ui.top0,
            ui.left35_0,
            { width: 1, height: "56%", transform: [{ rotate: "14deg" }] },
          ]}
          gradient={["transparent", "rgba(105,120,255,0.14)", "transparent"]}
          gradientDirection="down"
        />
        <Box
          style={[
            ui.fixed,
            ui.top0,
            ui.right28,
            { width: 1, height: "42%", transform: [{ rotate: "-9deg" }] },
          ]}
          gradient={["transparent", "rgba(146,125,255,0.12)", "transparent"]}
          gradientDirection="down"
        />
      </Box>

      {/* Bottom atmospheric vignette */}
      <Box
        pointerEvents="none"
        style={[ui.fixed, ui.inset0]}
        gradient={["rgba(8,11,24,0.10)", "transparent", "rgba(8,11,24,0.72)", "rgba(8,11,24,0.98)"]}
        gradientDirection="down"
      />

      {/* Top brand bar */}
      <Box style={[s.topBar, { paddingTop: Math.max(14, insets.top + 8) }]}>
        <BrandWordmark width={112} />
      </Box>

      {/* Center cinematic dissolve stage (supports swipe left/right + dot/next controls) */}
      <View style={s.stageWrap} {...panResponder.panHandlers}>
        <Animated.View
          style={[
            s.slideInner,
            {
              opacity: stageOpacity,
              transform: [{ translateY: stageShift }, { scale: stageScale }],
            },
          ]}
        >
          {activeIndex === 0 ? (
            <CircleArtwork orbit={orbit} breathe={breathe} />
          ) : activeIndex === 1 ? (
            <RadarArtwork pulse={pulse} floatVal={floatVal} />
          ) : (
            <RoomsArtwork floatVal={floatVal} breathe={breathe} />
          )}

          <Box style={s.copyBlock}>
            <Label style={s.eyebrow}>{t(slide.eyebrow)}</Label>
            <Box style={s.headlineWrap}>
              <Label adjustsFontSizeToFit minimumFontScale={0.78} numberOfLines={1} style={s.headlineWhite}>
                {t(slide.titleLine1)}
              </Label>
              <Label adjustsFontSizeToFit minimumFontScale={0.78} numberOfLines={1} style={s.headlineAccent}>
                {t(slide.titleLine2)}
              </Label>
            </Box>
            <EditorialQuote>{t(slide.body)}</EditorialQuote>
          </Box>
        </Animated.View>
      </View>

      {/* Indicators + calm persistent actions + inline bottom footnote & language switch */}
      <Box style={[s.footer, { paddingBottom: Math.max(20, 22 + insets.bottom) }]}>
        <Box style={s.dotsRow}>
          {SLIDES.map((item, idx) => {
            const active = idx === activeIndex;
            return (
              <Touch
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`${idx + 1} / ${SLIDES.length}`}
                accessibilityState={{ selected: active }}
                onPress={() => goManual(idx)}
                style={s.dotHit}
              >
                <View style={[s.dot, active && s.dotActive]} />
              </Touch>
            );
          })}
        </Box>

        <Box style={s.ctaGroup}>
          <Touch
            onPress={() => navigate("onboarding-1")}
            style={[
              [ui.wFull, ui.py4, ui.rounded2xl, ui.textBase, ui.fontSemibold, ui.trackingWide],
              { color: palette.text },
            ]}
            gradient={palette.actionGradient}
          >
            {t("Üyelik Başvurusu Yap")}
          </Touch>

          <Touch
            accessibilityLabel={t("Giriş Yap")}
            onPress={() => navigate("login")}
            style={[[ui.wFull, ui.flex, ui.itemsCenter, ui.justifyCenter], { minHeight: 40 }]}
          >
            <Label numberOfLines={1} style={[ui.textSm, ui.textWhite50]}>
              {t("Zaten üye misin?")}{" "}
              <Label style={[[ui.textSm, ui.fontSemibold], { color: palette.accent }]}>
                {t("Giriş yap")}
              </Label>
            </Label>
          </Touch>

          <Box style={s.footnoteRow}>
            <LockIcon size={11} strokeWidth={1.8} style={{ color: "rgba(255,255,255,0.28)" }} />
            <Label style={s.footnoteText}>{t("Referansla başlayan özel bir topluluk.")}</Label>
            <Label style={s.footnoteSep}>·</Label>
            <Touch
              accessibilityRole="button"
              accessibilityLabel={lang === "tr" ? "English" : "Türkçe"}
              onPress={() => { void setPreference(lang === "tr" ? "en" : "tr"); }}
              style={s.langHit}
            >
              <Label style={s.langLinkText}>{lang === "tr" ? "English" : "Türkçe"}</Label>
            </Touch>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

const s = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    paddingHorizontal: 24,
    paddingBottom: 4,
    zIndex: 10,
  },
  stageWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    zIndex: 5,
  },
  slideInner: {
    width: "100%",
    maxWidth: 420,
    alignItems: "flex-start",
    gap: 18,
  },
  artStage: {
    width: "100%",
    height: 162,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  ambientGlow: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(105,120,255,0.22)",
  },
  orbitOuter: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 1,
    borderColor: "rgba(185,195,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  orbitInner: {
    position: "absolute",
    width: 102,
    height: 102,
    borderRadius: 51,
    borderWidth: 1,
    borderColor: "rgba(146,125,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  orbitNode: {
    position: "absolute",
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(19,24,52,0.92)",
    borderWidth: 1,
    borderColor: "rgba(185,195,255,0.28)",
    alignItems: "center",
    justifyContent: "center",
  },
  nodeTop: { top: -14, left: 61 },
  nodeBottomLeft: { bottom: 12, left: 4 },
  orbitDot: {
    position: "absolute",
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#c7ceff",
  },
  dotRight: { right: -3, top: 72 },
  dotInnerTop: { top: -3, left: 48, backgroundColor: palette.accent },
  coreSeal: {
    width: 66,
    height: 66,
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: "rgba(22,28,60,0.84)",
    borderWidth: 1,
    borderColor: "rgba(199,206,255,0.34)",
    alignItems: "center",
    justifyContent: "center",
  },
  radarDish: {
    position: "absolute",
    width: 148,
    height: 148,
    borderRadius: 74,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(185,195,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  radarCrossH: {
    position: "absolute",
    width: "100%",
    height: 1,
    backgroundColor: "rgba(185,195,255,0.08)",
  },
  radarCrossV: {
    position: "absolute",
    height: "100%",
    width: 1,
    backgroundColor: "rgba(185,195,255,0.08)",
  },
  radarWave: {
    position: "absolute",
    width: 132,
    height: 132,
    borderRadius: 66,
    borderWidth: 1.5,
    borderColor: "rgba(139,150,255,0.55)",
  },
  radarCoreDot: {
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: "#c7ceff",
    borderWidth: 3,
    borderColor: "rgba(105,120,255,0.55)",
  },
  beaconPill: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(19,24,52,0.92)",
    borderWidth: 1,
    borderColor: "rgba(185,195,255,0.28)",
  },
  beaconTopRight: { top: 20, right: 32 },
  beaconBottomLeft: { bottom: 20, left: 30 },
  beaconLiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: palette.accent,
  },
  roomCardBack: {
    position: "absolute",
    width: 174,
    height: 92,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(185,195,255,0.14)",
    padding: 14,
    justifyContent: "flex-end",
    gap: 7,
    top: 24,
  },
  roomBarShort: {
    width: "44%",
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(199,206,255,0.16)",
  },
  roomBarMid: {
    width: "68%",
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(199,206,255,0.10)",
  },
  roomCardFront: {
    width: 198,
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: "rgba(20,26,56,0.88)",
    borderWidth: 1,
    borderColor: "rgba(199,206,255,0.30)",
    padding: 16,
    gap: 10,
  },
  roomHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  roomIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: "rgba(105,120,255,0.20)",
    borderWidth: 1,
    borderColor: "rgba(199,206,255,0.26)",
    alignItems: "center",
    justifyContent: "center",
  },
  roomAvatars: {
    flexDirection: "row",
    alignItems: "center",
  },
  miniOrb: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#141a38",
  },
  miniOrbOverlap: {
    marginLeft: -6,
  },
  roomLinePrimary: {
    width: "82%",
    height: 7,
    borderRadius: 4,
    backgroundColor: "rgba(238,241,255,0.26)",
  },
  roomLineSecondary: {
    width: "54%",
    height: 6,
    borderRadius: 4,
    backgroundColor: "rgba(199,206,255,0.14)",
  },
  copyBlock: {
    width: "100%",
    gap: 10,
  },
  eyebrow: {
    color: palette.accent,
    fontFamily: "Outfit-Medium",
    fontSize: 11,
    letterSpacing: 3,
  },
  headlineWrap: {
    gap: 0,
  },
  headlineWhite: {
    fontFamily: "Fraunces",
    fontSize: 34,
    lineHeight: 40,
    fontStyle: "italic",
    color: "#ffffff",
    textShadowColor: "rgba(0,0,0,0.45)",
    textShadowRadius: 12,
  },
  headlineAccent: {
    fontFamily: "Fraunces",
    fontSize: 34,
    lineHeight: 40,
    fontStyle: "italic",
    color: "#c7ceff",
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowRadius: 12,
  },
  footer: {
    paddingHorizontal: 24,
    gap: 14,
    zIndex: 10,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 30,
  },
  dotHit: {
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.22)",
  },
  dotActive: {
    backgroundColor: "#c7ceff",
    shadowColor: "#8b96ff",
    shadowOpacity: 0.9,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
  ctaGroup: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
    gap: 8,
  },
  footnoteRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 6,
    paddingTop: 2,
  },
  footnoteText: {
    fontSize: 11,
    color: "rgba(255,255,255,0.28)",
    letterSpacing: 0.2,
  },
  footnoteSep: {
    fontSize: 11,
    color: "rgba(255,255,255,0.22)",
  },
  langHit: {
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  langLinkText: {
    fontSize: 11,
    color: "rgba(199,206,255,0.62)",
    letterSpacing: 0.2,
    textDecorationLine: "underline",
  },
});
