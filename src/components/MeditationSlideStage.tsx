import React, { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

interface SlideUpTransitionProps {
  cardHeight: number;
  outgoing: React.ReactNode;
  incoming: React.ReactNode;
}

function SlideUpTransition({ cardHeight, outgoing, incoming }: SlideUpTransitionProps) {
  const [progress] = useState(() => new Animated.Value(0));
  const [done, setDone] = useState(false);

  useEffect(() => {
    let active = true;
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: 560,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    anim.start(() => {
      if (active) setDone(true);
    });
    return () => {
      active = false;
      anim.stop();
    };
  }, [progress]);

  const outgoingY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -cardHeight],
  });
  const incomingY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [cardHeight, 0],
  });

  return (
    <View style={[styles.stage, { height: cardHeight }]}>
      {!done && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.layer,
            {
              height: cardHeight,
              transform: [{ translateY: outgoingY }],
            },
          ]}
        >
          {outgoing}
        </Animated.View>
      )}
      <Animated.View
        style={[
          styles.layer,
          {
            height: cardHeight,
            transform: [{ translateY: done ? 0 : incomingY }],
          },
        ]}
      >
        {incoming}
      </Animated.View>
    </View>
  );
}

interface MeditationSlideStageProps {
  cardHeight: number;
  animId: number;
  reduceMotion: boolean;
  outgoing: React.ReactNode | null;
  incoming: React.ReactNode;
}

/**
 * Renders Meditation passages with a smooth bottom-to-top vertical scroll
 * transition whenever advancing to the next passage, while keeping single-source
 * text-to-audio synchronization intact.
 */
export function MeditationSlideStage({
  cardHeight,
  animId,
  reduceMotion,
  outgoing,
  incoming,
}: MeditationSlideStageProps) {
  if (animId <= 0 || !outgoing || reduceMotion) {
    return <View style={[styles.stage, { height: cardHeight }]}>{incoming}</View>;
  }
  return (
    <SlideUpTransition
      key={animId}
      cardHeight={cardHeight}
      outgoing={outgoing}
      incoming={incoming}
    />
  );
}

const styles = StyleSheet.create({
  stage: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  layer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    width: '100%',
  },
});
