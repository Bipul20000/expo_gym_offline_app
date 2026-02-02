import { Colors } from '@/constants/Colors';
import React from 'react';
import { Dimensions, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

interface LineChartProps {
    data: number[];
    labels: string[];
    color?: string;
    width?: number;
    height?: number;
}

export const SimpleLineChart = ({
    data,
    labels,
    color = Colors.dark.primary,
    width = Dimensions.get('window').width - 80,
    height = 220
}: LineChartProps) => {
    if (data.length === 0) return null;

    const padding = 20;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;

    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;

    // Helper to scale Y values
    const getY = (value: number) => {
        return chartHeight - ((value - min) / range) * chartHeight + padding;
    };

    // Helper to scale X values
    const getX = (index: number) => {
        const denominator = data.length - 1 || 1;
        return (index / denominator) * chartWidth + padding;
    };

    // Create Path
    const path = data.map((val, index) => {
        const x = getX(index);
        const y = getY(val);
        return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');

    return (
        <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={width} height={height}>
                {/* Grid Lines (simplified) */}
                <Line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke={Colors.dark.surfaceHighlight} strokeWidth="2" />
                <Line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke={Colors.dark.surfaceHighlight} strokeWidth="2" />

                {/* The Line */}
                <Path d={path} stroke={color} strokeWidth="3" fill="none" />

                {/* Data Points */}
                {data.map((val, index) => (
                    <Circle
                        key={index}
                        cx={getX(index)}
                        cy={getY(val)}
                        r="4"
                        fill={Colors.dark.background}
                        stroke={color}
                        strokeWidth="2"
                    />
                ))}

                {/* Labels */}
                {labels.map((label, index) => (
                    <SvgText
                        key={index}
                        x={getX(index)}
                        y={height - 2}
                        fontSize="10"
                        fill={Colors.dark.textSecondary}
                        textAnchor="middle"
                    >
                        {label}
                    </SvgText>
                ))}
            </Svg>
        </View>
    );
};
