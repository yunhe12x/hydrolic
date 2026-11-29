# WATER · RO 净水工程实验室

基于 **Blender 5.1.2 + Three.js** 的五级反渗透净水教学网站，中文界面，静态部署。

## 启动与验证

```sh
npm ci
npm run dev
npm test
npm run build
```

`dist/` 是独立静态站点，可部署到 Sites、Cloudflare Pages、Vercel 或其他静态主机。
仓库已启用 GitHub Pages（Source: GitHub Actions），推送 main 后会自动测试、构建并发布。

## 交互

- 真实 Blender 导出的 GLB 模型，407 个对象；旋转、缩放、点击选择、爆炸拆解、内部透视、截图。
- 五级滤芯、压力桶、隔膜泵、进水阀、冲洗阀、高低压开关、止回阀、限流器和专用龙头。
- 动态管路流向，压力桶支路双向流，冲洗旁通，原水和产水取压支路。
- 制水、取水、满桶、冲洗、缺水、漏水、断电工况；24 V DC 控制器驱动示意。
- 原水压力、温度、TDS、空桶预充、污染负荷参数；表压/绝压换算、压力桶气体方程、膜净驱动压力、温度修正、流量与盐平衡、高压回差。
- 四个联动视图，资料出处、模型假设与连接维护细节。

## Blender 源资产

`public/models/water-system.blend` 是可编辑源文件，`water-system.glb` 由同一场景导出。

在 Blender Python 中运行 `scripts/build_model.py` 可以重新生成。也可用支持的 Python 及 bpy 模块：

```sh
python -m pip install bpy==5.1.2
python scripts/build_model.py
```

模型使用可识别的部件层级与 glTF extras。所有材质程序化建立，不依赖外部贴图。

## 模型范围

采用一种通用的有桶、24 V DC 增压 RO 拓扑。并非品牌整机复刻、CAD 制造图、施工图或饮用水合格证明。结构和薄膜层厚度经教学放大，阈值为示例设定。计算为准稳态简化模型，未接实际传感器；没有实现沿程传质、浓差极化、微生物动力学或产品级泵曲线。

压力桶使用绝对压力气体方程；0.50 bar(g) 空桶预充不代表所有产品预充要求。额定压力、电源形式、接线、消毒和换芯按选定制造商说明执行。

## 资料

- [DuPont FilmTec 技术手册](https://www.dupont.com/content/dam/water/amer/us/en/water/public/documents/en/RO-NF-FilmTec-Manual-45-D01504-en.pdf)
- [John Guest 产品目录](https://www.johnguest.com/sites/default/files/files/john-guest-catalog-may-2022.pdf)
- [Amtrol RO 桶选型](https://www.amtrol.com/wp-content/uploads/2025/08/MC8250-07_25-RO-Brochure.pdf)
- [Applied Membranes Aquatec 泵资料](https://www.appliedmembranes.com/pages/aquatec-booster)

源文件 `src/simulation.js` 内记录单位与简化条件。
