<h1 align="center">TransLayers: Video Layered Depth Recovery in Transparent Scenes</h1>

<p align="center">
  Jiyuan Hu<sup>1</sup> · Mingwei Li<sup>1,2</sup> · Zongxin Yang<sup>1</sup> · Yi Yang<sup>1</sup>
</p>
<p align="center">
  <sup>1</sup> College of Artificial Intelligence, Zhejiang University &nbsp;·&nbsp; <sup>2</sup> Zhongguancun Academy
</p>
<p align="center">
  <a href="https://arxiv.org/pdf/2612.01792"><img src="https://img.shields.io/badge/arXiv-2612.01792-b31b1b?style=flat" alt="Paper (arXiv)"></a>
  <a href="https://little612pea.github.io/TransLayers/"><img src="https://img.shields.io/badge/Project-Page-477a36?style=flat" alt="Project page"></a>
  <a href="https://github.com/little612pea/TransLayers"><img src="https://img.shields.io/badge/GitHub-Code-418414?style=flat&amp;logo=github" alt="GitHub code"></a>
  <a href="https://huggingface.co/spaces/little612pea/TransLayers"><img src="https://img.shields.io/badge/%E2%96%B6%20Spaces-Demo-266c79?style=flat" alt="Run the TransLayers demo"></a>
  <a href="https://huggingface.co/datasets/little612pea/Translayers-vid-Preview"><img src="https://img.shields.io/badge/Hugging%20Face-Dataset-956900?style=flat&amp;logo=huggingface" alt="Hugging Face dataset"></a>
  <a href="#citation"><img src="https://img.shields.io/badge/Cite-BibTeX-2177a6?style=flat" alt="Cite with BibTeX"></a>
</p>

Official repository for **TransLayers**. Given a monocular RGB video, TransLayers predicts which surfaces each viewing ray meets and how far away they are, from the front of the glass to the scene beyond it.

[![A robot passes through a revolving glass door. Four depth maps show successive surfaces along a viewing ray. The lower panels compare predictions with ground truth and show examples from TransLayers-Vid.](assets/teaser.png)](assets/teaser.png)

[Video overview](https://little612pea.github.io/TransLayers/#film) · [Interactive comparisons](https://little612pea.github.io/TransLayers/#comparisons)

## Overview

As the camera moves around a glass display case, the same point on its rear pane may be visible through the front pane alone or through both the pane and a goblet. Its 3D position stays fixed, but its layer index changes.

- **Task.** For each video frame, predict the depth and existence of up to four surfaces per pixel, ordered along the viewing ray.
- **Dataset.** TransLayers-Vid provides RGB videos of 600 synthetic scenes with frame-aligned depth maps, intersection validity, and camera poses.
- **Method.** S2S-DiT shares scene features across layers and predicts each surface separately. CVLM uses first-surface features from earlier views to recover surfaces that appear deeper in the current view.

## Citation

```bibtex
@misc{hu2026translayers,
  title  = {{TransLayers}: Video Layered Depth Recovery in Transparent Scenes},
  author = {Hu, Jiyuan and Li, Mingwei and Yang, Zongxin and Yang, Yi},
  year   = {2026},
  eprint = {2612.01792},
  archivePrefix = {arXiv},
  primaryClass = {cs.CV},
  url = {https://arxiv.org/abs/2612.01792}
}
```
