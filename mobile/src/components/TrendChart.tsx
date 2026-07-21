/**
 * TrendChart.tsx — Simple pain trend line chart
 * 
 * Pure React Native implementation (no chart library dependency).
 * Draws a line chart from daily pain averages.
 */

import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { colors, spacing, fontSize, borderRadius } from '../theme/colors';

interface DataPoint {
  date: string;
  avg: number;
}

interface Props {
  data: DataPoint[];
  height?: number;
  title?: string;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_WIDTH = SCREEN_WIDTH - spacing.lg * 2 - 40; // padding + y-axis labels

export default function TrendChart({ data, height = 180, title = 'Pain Trend' }: Props) {
  if (data.length === 0) {
    return (
      <View style={[styles.container, { height }]}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.emptyText}>No data yet. Complete a few sessions to see your trend.</Text>
      </View>
    );
  }

  const maxPain = 10;
  const points = data.map((d, i) => {
    const x = (i / Math.max(data.length - 1, 1)) * CHART_WIDTH;
    const y = height - 50 - (d.avg / maxPain) * (height - 70);
    return { x, y, value: d.avg, date: d.date };
  });

  // Build SVG-like polyline path using views
  const pathPoints = points.map(p => `${p.x},${p.y}`).join(' ');

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>

      <View style={[styles.chartArea, { height }]}>
        {/* Y-axis labels */}
        <View style={styles.yAxis}>
          {[10, 7, 5, 3, 0].map(v => (
            <Text key={v} style={styles.yLabel}>{v}</Text>
          ))}
        </View>

        {/* Chart plot area */}
        <View style={styles.plotArea}>
          {/* Horizontal grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map(ratio => (
            <View
              key={ratio}
              style={[
                styles.gridLine,
                { top: ratio * (height - 70) + 10 },
              ]}
            />
          ))}

          {/* Data line using overlapping dots */}
          {points.map((p, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  left: p.x - 4,
                  top: p.y - 4,
                  backgroundColor: p.value <= 3
                    ? colors.painLow
                    : p.value <= 6
                    ? colors.painMid
                    : colors.painHigh,
                },
              ]}
            >
              {/* Connecting line segment */}
              {i > 0 && (
                <View
                  style={[
                    styles.lineSegment,
                    {
                      width: Math.sqrt(
                        Math.pow(points[i].x - points[i - 1].x, 2) +
                        Math.pow(points[i].y - points[i - 1].y, 2)
                      ),
                      transform: [
                        {
                          rotate: `${Math.atan2(
                            points[i].y - points[i - 1].y,
                            points[i].x - points[i - 1].x
                          )}rad`,
                        },
                      ],
                      left: -(Math.sqrt(
                        Math.pow(points[i].x - points[i - 1].x, 2) +
                        Math.pow(points[i].y - points[i - 1].y, 2)
                      ) - 4),
                      top: 3,
                    },
                  ]}
                />
              )}
            </View>
          ))}
        </View>
      </View>

      {/* X-axis dates */}
      <View style={styles.xAxis}>
        {data.length > 0 && (
          <>
            <Text style={styles.xLabel}>
              {new Date(data[0].date).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
            </Text>
            {data.length > 1 && (
              <Text style={styles.xLabel}>
                {new Date(data[data.length - 1].date).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
              </Text>
            )}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    fontSize: fontSize.md,
    fontWeight: '700',
    color: colors.navy,
    marginBottom: spacing.sm,
  },
  emptyText: {
    fontSize: fontSize.sm,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 40,
  },
  chartArea: {
    flexDirection: 'row',
  },
  yAxis: {
    width: 25,
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  yLabel: {
    fontSize: 10,
    color: colors.textMuted,
    textAlign: 'right',
  },
  plotArea: {
    flex: 1,
    position: 'relative',
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: colors.divider,
  },
  dot: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    zIndex: 2,
  },
  lineSegment: {
    position: 'absolute',
    height: 2,
    backgroundColor: colors.teal,
    opacity: 0.4,
    zIndex: 1,
    transformOrigin: 'left center',
  },
  xAxis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    marginLeft: 25,
  },
  xLabel: {
    fontSize: 10,
    color: colors.textMuted,
  },
});
