(() => {
  const root = document.querySelector('#benchmark-charts');
  const sg = 'SeeGroup', ours = 'TransLayers', da3 = 'Depth Anything 3 (DA3)', da3l = 'DA3-L';
  const methods = [da3l, sg, ours];
  const colors = {
    [sg]: '#306889', [ours]: '#127f80', [da3]: '#ac692f', [da3l]: '#ac692f',
    '9-frame': '#787481', '45-frame': '#127f80'
  };

  function element(tag, name, text) {
    const node = document.createElement(tag);
    if (name) node.className = name;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function legend(series) {
    const list = element('ul', 'bench-legend');
    for (const method of series) {
      const item = element('li', '', method);
      item.style.setProperty('--series', colors[method]);
      list.append(item);
    }
    return list;
  }

  function metricDirection(higher = false) {
    const note = element('span', 'bench-direction');
    const arrow = element('span', 'bench-direction-arrow', higher ? '↑' : '↓');
    arrow.setAttribute('aria-hidden', 'true');
    note.append(arrow, higher ? 'Higher is better' : 'Lower is better');
    return note;
  }

  function newGroup(title) {
    const section = element('section', 'bench-group');
    const grid = element('div', 'bench-panels');
    section.append(element('h3', '', title), grid);
    root.append(section);
    return grid;
  }

  function panel(grid, title, scope, series, sharedDirection = false) {
    const card = element('section', 'bench-panel');
    const context = element('p', 'bench-scope', scope);
    if (sharedDirection) context.append(' ', metricDirection());
    card.append(element('h4', '', title), context, legend(series));
    grid.append(card);
    return card;
  }

  function horizontalPanel(grid, title, scope, series, rows) {
    const card = panel(grid, title, scope, series, true);
    for (const [name, description, baseline, prediction, reduction] of rows) {
      const row = element('div', 'bench-row');
      const header = element('div', 'bench-row-header');
      header.append(element('h5', '', name), element('span', 'bench-gain', reduction + '% lower'));
      row.append(header, element('p', 'bench-context', description));
      [baseline, prediction].forEach((value, index) => {
        const line = element('div', 'bench-horizontal');
        line.append(element('span', 'bench-sr', series[index] + ' '));
        const bar = element('i', 'bench-length');
        bar.style.width = (100 * value / 40) + '%';
        bar.style.backgroundColor = colors[series[index]];
        line.append(bar, element('span', '', value.toFixed(2)));
        row.append(line);
      });
      card.append(row);
    }
  }

  const depth = newGroup('Depth accuracy');
  horizontalPanel(depth, 'Transparent scenes', 'Mean REL (%) across L1, L3, L5 and L7', [sg, ours], [
    ['TransLayers-Vid Short', 'Short video sequences', 25.52, 10.58, 58.6],
    ['TransLayers-Vid Long', 'Long video sequences', 35.59, 18.25, 48.7],
    ['LayeredDepth-Syn', 'Single images', 11.18, 10.61, 5.1]
  ]);
  horizontalPanel(depth, 'First-surface results on general scenes', 'First-surface REL (%) over all valid pixels', [da3, ours], [
    ['TransPhy3D', 'Synthetic scenes featuring transparent objects', 28.16, 11.04, 60.8],
    ['TartanAir', 'Simulated environments', 14.12, 6.42, 54.5],
    ['Bonn', 'Real indoor scenes', 4.73, 2.96, 37.4]
  ]);

  function verticalPanel(grid, title, scope, series, metrics, layout) {
    const sharedDirection = layout === 'bias-metrics';
    const card = panel(grid, title, scope, series, sharedDirection);
    const charts = element('div', 'bench-multiples ' + layout);
    for (const [label, low, high, values] of metrics) {
      const figure = element('figure', 'bench-metric');
      const caption = element('figcaption');
      caption.append(element('span', 'bench-metric-title', label.replace(/ [↓↑]$/, '')));
      if (!sharedDirection) caption.append(metricDirection(label.endsWith('↑')));
      if (low > 0) caption.append(element('small', 'bench-zoom', 'Axis ' + low + '–' + high + '%'));
      figure.append(caption);
      const plot = element('div', 'bench-plot');
      const axis = element('div', 'bench-axis');
      axis.setAttribute('aria-hidden', 'true');
      axis.append(element('span', '', high), element('span', '', low));
      const bars = element('div', 'bench-bars');
      values.forEach((value, index) => {
        const bar = element('div', 'bench-column');
        bar.style.height = (100 * (Number(value) - low) / (high - low)) + '%';
        bar.style.backgroundColor = colors[series[index]];
        const number = element('span', 'bench-value', value);
        number.prepend(element('span', 'bench-sr', series[index] + ' '));
        bar.append(number);
        bars.append(bar);
      });
      plot.append(axis, bars);
      figure.append(plot);
      charts.append(figure);
    }
    card.append(charts);
  }

  const additional = newGroup('Zero-shot depth and temporal stability');
  verticalPanel(additional, 'Booster', 'Zero-shot · All valid pixels', methods, [
    ['REL (%) ↓', 0, 4, ['3.10', '3.49', '2.91']],
    ['RMSE (cm) ↓', 0, 6, ['5.61', '5.37', '4.64']],
    ['δ₁ (%) ↑', 97.5, 100, ['98.08', '99.45', '99.62']]
  ], 'three-metrics');
  verticalPanel(additional, 'ClearGrasp', 'Zero-shot · Transparent-object pixels', methods, [
    ['REL (%) ↓', 0, 4, ['2.41', '1.65', '1.22']],
    ['RMSE (cm) ↓', 0, 6, ['1.65', '1.18', '0.96']],
    ['δ₁ (%) ↑', 99.85, 100, ['99.91', '99.91', '99.93']]
  ], 'three-metrics');
  verticalPanel(additional, 'Temporal stability', 'TransLayers-Vid Long · Averaged over four layers', [sg, ours], [
    ['DTCE (m) ↓', 0, 0.15, ['0.1202', '0.0781']],
    ['TGSE (m²) ↓', 0, 0.25, ['0.2127', '0.1712']]
  ], 'two-metrics');
  verticalPanel(additional, 'Median absolute frame bias', 'One trajectory · Bias (%)', ['9-frame', '45-frame'], [
    ['L1', 0, 30, ['25.39', '4.97']], ['L3', 0, 30, ['18.94', '5.25']],
    ['L5', 0, 30, ['17.12', '4.13']], ['L7', 0, 30, ['19.61', '5.09']]
  ], 'bias-metrics');
})();
