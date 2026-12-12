import { BarChart, FunnelChart, HeatmapChart, LineChart, SankeyChart, ScatterChart, TreemapChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent, VisualMapContinuousComponent } from 'echarts/components'
import { init, use } from 'echarts/core'
import { SVGRenderer } from 'echarts/renderers'

use([BarChart, LineChart, HeatmapChart, ScatterChart, FunnelChart, TreemapChart, SankeyChart, GridComponent, LegendComponent, TooltipComponent, VisualMapContinuousComponent, SVGRenderer])

export { init }
