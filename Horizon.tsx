import React from 'react';
import { View } from 'react-native';

// A decorative skyline. Buildings are sized relative to the illustration.
export function Horizon({ day }: { day: boolean }) {
  return (
    <View
      pointerEvents="none"
      accessible={false}
      style={{
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: '55%',
        height: 188,
        overflow: 'hidden',
      }}
    >
      {[160, 123, 87].map((size, i) => (
        <View
          key={size}
          style={{
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: size / 2,
            right: 83 - size / 2,
            top: 82 - size / 2,
            backgroundColor: day
              ? ['#ce756f', '#e99068', '#ffe0a0'][i]
              : ['#313b74', '#49518c', '#fbe4b8'][i],
          }}
        />
      ))}
      {!day &&
        [10, 29, 43, 75, 94].map((x, i) => (
          <View
            key={x}
            style={{
              position: 'absolute',
              left: `${x}%`,
              top: 15 + ((i * 29) % 70),
              width: 3,
              height: 3,
              backgroundColor: '#fff5de',
              borderRadius: 2,
            }}
          />
        ))}
      {[
        [24, 44, 27, 54, 70, 47, 39, 89, 56, 35, 64],
        [11, 21, 14, 35, 21, 30, 53, 34, 23, 42, 28],
      ].map((row, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            bottom: i ? 0 : 8,
            left: 0,
            right: 0,
            flexDirection: 'row',
            alignItems: 'flex-end',
          }}
        >
          {row.map((height, j) => (
            <View
              key={j}
              style={{
                flex: 1,
                height,
                backgroundColor: i ? '#182337' : day ? '#843f52' : '#232b54',
                paddingTop: 6,
              }}
            >
              {j % 3 !== 0 &&
                [0, 1, 2].map((k) => (
                  <View
                    key={k}
                    style={{
                      width: '32%',
                      height: 2,
                      marginLeft: 4,
                      marginBottom: 4,
                      backgroundColor: k === j % 3 ? '#ffcc79' : '#ffffff24',
                    }}
                  />
                ))}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
