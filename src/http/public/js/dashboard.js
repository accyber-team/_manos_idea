// Comparativo: vendido por período (colunas por ano), vendido acumulado no ano (linhas) e, na seção recolhida,
// composição do forecast por status (100% empilhado), montada só quando a seção é aberta.
(function (C) {
  var d = C.data('dashboard-data');
  if (!d) return;
  var years = d.years;
  var labels = d.buckets.map(function (b) { return b.label + (b.beyondLimit ? ' *' : ''); });

  C.make('chart-won', {
    tooltip: { valueFormatter: function (v) { return v == null ? '—' : C.compact(v * 100); } },
    xAxis: { data: labels },
    yAxis: { axisLabel: { formatter: function (v) { return C.compact(v * 100); } } },
    series: years.map(function (y, i) {
      return {
        name: String(y), type: 'bar', barGap: '10%', barMaxWidth: 36, itemStyle: { color: C.COLORS.years[i] }, emphasis: { focus: 'series' },
        data: d.buckets.map(function (b) { var s = b.byYear[y]; return s ? s.won.cents / 100 : null; }),
        label: { show: d.buckets.length <= 6, position: 'top', color: C.COLORS.muted, fontSize: 11, formatter: function (p) { return p.value == null ? '' : C.compact(p.value * 100); } },
      };
    }),
  });

  var running = years.map(function () { return 0; });
  C.make('chart-won-cum', {
    tooltip: { valueFormatter: function (v) { return v == null ? '—' : C.compact(v * 100); } },
    xAxis: { data: labels, boundaryGap: false },
    yAxis: { axisLabel: { formatter: function (v) { return C.compact(v * 100); } } },
    series: years.map(function (y, i) {
      return {
        name: String(y), type: 'line', symbol: 'circle', symbolSize: 6, itemStyle: { color: C.COLORS.years[i] }, lineStyle: { width: 2.5 },
        emphasis: { focus: 'series' },
        data: d.buckets.map(function (b) {
          var s = b.byYear[y];
          if (!s) return null;
          running[i] += s.won.cents;
          return running[i] / 100;
        }),
      };
    }),
  });

  // Vendido mensal por torre: um gráfico por ano, tom cheio = solução, tom claro = serviço, mesma escala nos dois.
  // A linha invisível "Vendido" carrega o rótulo do total no topo da coluna e o total na dica.
  var allRows = d.wonByTorre.reduce(function (acc, t) { return acc.concat(t.rows); }, []);
  var peak = Math.max.apply(null, allRows.map(function (r) { return r.wonCents / 100; }).concat(0));
  var step = Math.pow(10, Math.floor(Math.log10(peak || 1)));
  var yMax = Math.ceil(peak * 1.05 / step) * step;
  var torreKeys = Object.keys(d.torres).filter(function (k) { return k !== 'outro' || allRows.some(function (r) { return r.outro; }); });
  d.wonByTorre.forEach(function (t, i) {
    var shades = { solucao: C.COLORS.years[i], servico: C.COLORS.yearsLight[i], outro: C.COLORS.muted };
    C.make('chart-torre-' + t.year, {
      legend: { data: torreKeys.map(function (k) { return d.torres[k]; }), selectedMode: false },
      tooltip: { valueFormatter: function (v) { return v == null ? '—' : C.money(v * 100); } },
      xAxis: { data: t.rows.map(function (r) { return r.label.replace('–', '–\n'); }), axisLabel: { interval: 0, fontSize: 11 } },
      yAxis: { max: yMax, axisLabel: { formatter: function (v) { return C.compact(v * 100); } } },
      series: torreKeys.map(function (k) {
        return {
          name: d.torres[k], type: 'bar', stack: 'torre', barMaxWidth: 28, itemStyle: { color: shades[k] },
          data: t.rows.map(function (r) { return r[k] / 100; }),
        };
      }).concat({
        name: 'Vendido', type: 'line', symbol: 'circle', lineStyle: { opacity: 0 }, itemStyle: { color: C.COLORS.text }, silent: true,
        showAllSymbol: true, symbolSize: 1,
        data: t.rows.map(function (r) { return r.wonCents / 100; }),
        label: { show: true, position: 'top', color: C.COLORS.text, fontSize: 11, formatter: function (p) { return C.thousands(p.value * 100); } },
      }),
    });
  });

  function mix() {
    // Uma categoria por (período, ano) para que a barra empilhada identifique o ano no rótulo, não só pela cor.
    var cats = [], cells = [];
    d.buckets.forEach(function (b) {
      years.forEach(function (y) { cats.push(b.label + ' ' + String(y).slice(2)); cells.push(b.byYear[y]); });
    });
    var statuses = ['won', 'delayed', 'lost', 'open'];
    return C.make('chart-mix', {
      tooltip: { valueFormatter: function (v) { return v == null ? '—' : C.pct(v / 100); } },
      xAxis: { data: cats, axisLabel: { interval: 0, rotate: cats.length > 12 ? 45 : 0, fontSize: 11 } },
      yAxis: { max: 100, axisLabel: { formatter: '{value}%' } },
      series: statuses.map(function (s) {
        return {
          name: C.STATUS_LABEL[s], type: 'bar', stack: 'mix', barMaxWidth: 28, barCategoryGap: '35%',
          itemStyle: { color: C.COLORS.status[s], borderColor: '#fff', borderWidth: 1 },
          emphasis: { focus: 'series' },
          data: cells.map(function (c) { return c && c[s].pct != null ? Math.round(c[s].pct * 1000) / 10 : null; }),
        };
      }),
    });
  }
  var details = document.getElementById('secondary-pipeline');
  if (details) {
    var mixChart = null;
    details.addEventListener('toggle', function () {
      if (!details.open) return;
      if (!mixChart) mixChart = mix(); else mixChart.resize();
    });
  }
})(window.Charts);
