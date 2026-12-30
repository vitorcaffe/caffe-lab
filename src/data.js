// Base de peças. Notas: GPU = desempenho relativo em 1440p (RTX 5090 = 100), CPU = jogos (9850X3D = 100)
// e trabalho pesado / multi-thread (9950X3D2 = 100). Fonte principal: hierarquias do Tom's Hardware (out/2026).
// Modelos antigos foram convertidos para a mesma escala ou estimados. Preços: menor preço visto em lojas do
// Brasil na data PRICE_DATE. null = sem preço de referência (o site manda pesquisar).
export const PRICE_DATE = '29/12/2026';

// nome | nota | VRAM | watts | preço | série (artigo da Wikipédia)
const G = `
RTX 5090|100|32|575|42239.99|n50
RTX 5080|76.7|16|360|12319.99|n50
RTX 5070 Ti|69.8|16|300|9679.99|n50
RTX 5070|57.6|12|220|6511.99|n50
RTX 5060 Ti 16GB|43.9|16|180|5455.99|n50
RTX 5060 Ti 8GB|41|8|180|3871.99|n50
RTX 5060|35.8|8|145|3431.99|n50
RTX 5050|27.1|8|130||n50
RTX 4090|85.7|24|450||n40
RTX 4080 Super|70.9|16|320||n40
RTX 4080|70.3|16|320||n40
RTX 4070 Ti Super|62.1|16|285||n40
RTX 4070 Ti|58.6|12|285||n40
RTX 4070 Super|54.5|12|220||n40
RTX 4070|46.5|12|200||n40
RTX 4060 Ti 16GB|36.2|16|165||n40
RTX 4060 Ti|35.2|8|160||n40
RTX 4060|28.4|8|115|3540.49|n40
RTX 3090 Ti|59.7|24|450||n30
RTX 3090|54.7|24|350||n30
RTX 3080 Ti|53.3|12|350||n30
RTX 3080|49|10|320||n30
RTX 3080 12GB|51|12|350||n30
RTX 3070 Ti|40|8|290||n30
RTX 3070|34.8|8|220||n30
RTX 3060 Ti|30.5|8|200||n30
RTX 3060|25|12|170|2815.99|n30
RTX 3060 8GB|21|8|170||n30
RTX 3050|17.8|8|130|2099|n30
RTX 3050 6GB|14.5|6|70|1671.99|n30
RTX 2080 Ti|35|11|250||n20
RTX 2080 Super|30|8|250||n20
RTX 2080|28|8|215||n20
RTX 2070 Super|27|8|215||n20
RTX 2070|24|8|175||n20
RTX 2060 Super|22.5|8|175||n20
RTX 2060|19.8|6|160||n20
RTX 2060 12GB|21|12|185||n20
GTX 1660 Ti|16.8|6|120||n16
GTX 1660 Super|16.8|6|125|1773.81|n16
GTX 1660|14.5|6|120||n16
GTX 1650 Super|12.7|4|100||n16
GTX 1650|9.5|4|75|1701.48|n16
GTX 1630|6|4|75||n16
GTX 1080 Ti|26|11|250||n10
GTX 1080|20|8|180||n10
GTX 1070 Ti|18.5|8|180||n10
GTX 1070|16.3|8|150||n10
GTX 1060 6GB|11.8|6|120||n10
GTX 1060 3GB|9.9|3|120||n10
GTX 1050 Ti|7.2|4|75|1014.99|n10
GTX 1050|5.4|2|75||n10
GT 1030|3|2|30|748.49|n10
GTX 980 Ti|14.6|6|250||n9
GTX 980|11.7|4|165||n9
GTX 970|9.8|4|145||n9
GTX 960|6.3|2|120||n9
GTX 950|5|2|90||n9
GTX 750 Ti|3.8|2|60||n7
GTX 750|3.2|1|55||n7
GTX 780 Ti|10|3|250||n7
GTX 780|8.3|3|250||n7
GTX 770|6.3|2|230||n7
GTX 760|4.9|2|170||n7
GT 740|1.5|2|64||n7
GT 730|0.9|2|49||n7
GT 710|0.5|2|19||n7
GTX 680|5.8|2|195||n6
GTX 670|5.3|2|170||n6
GTX 660 Ti|4.7|2|150||n6
GTX 660|4|2|140||n6
GTX 650 Ti|2.6|1|110||n6
GTX 650|1.7|1|64||n6
RX 9070 XT|69.7|16|304|7919.99|a9
RX 9070 GRE|51.8|12|220||a9
RX 9070|62.1|16|220|6999.99|a9
RX 9060 XT 16GB|40.2|16|160|4954.95|a9
RX 9060 XT 8GB|37.3|8|150|4899.99|a9
RX 7900 XTX|73.1|24|355||a7
RX 7900 XT|64.6|20|315||a7
RX 7900 GRE|54|16|260||a7
RX 7800 XT|50.7|16|263||a7
RX 7700 XT|43.4|12|245||a7
RX 7700|41|16|200||a7
RX 7650 GRE|28.5|8|170||a7
RX 7600 XT|30|16|190||a7
RX 7600|27.2|8|165|2727.99|a7
RX 6950 XT|53.5|16|335||a6
RX 6900 XT|50.2|16|300||a6
RX 6800 XT|47.6|16|300||a6
RX 6800|41|16|250||a6
RX 6750 XT|34.4|12|250||a6
RX 6700 XT|32.5|12|230||a6
RX 6650 XT|25|8|180||a6
RX 6600 XT|24.3|8|160||a6
RX 6600|20.5|8|132||a6
RX 6500 XT|11|4|107||a6
RX 6400|8|4|53||a6
RX 5700 XT|25.5|8|225||a5
RX 5700|23|8|180||a5
RX 5600 XT|20.8|6|150||a5
RX 5500 XT|14|8|130||a5
RX Vega 64|21.7|8|295||av
RX Vega 56|19|8|210||av
RX 590|14.4|8|225||a500
RX 580|13.7|8|185|899.61|a500
RX 570|11.2|4|150||a500
RX 560|5.5|4|80||a500
RX 550|3.5|4|50|679.92|a500
RX 480|13|8|150||a400
RX 470|11|4|120||a400
RX 460|5|4|75||a400
R9 390X|12|8|275||a300
R9 390|11.3|8|275||a300
R9 380X|9|4|190||a300
R9 380|8.5|4|190||a300
R7 370|4.7|2|110||a300
R7 360|3.2|2|100||a300
R9 290X|10.8|4|290||a200
R9 290|10|4|275||a200
R9 280X|7.3|3|250||a200
R9 280|6.3|3|200||a200
R9 270X|5|2|180||a200
R9 270|4.6|2|150||a200
R7 260X|3|2|115||a200
R7 250|1.3|1|65||a200
R7 240|0.9|2|30||a200
HD 7970|6.5|3|250||a70
HD 7950|5.6|3|200||a70
HD 7870|4.7|2|175||a70
HD 7850|3.9|2|130||a70
Arc B580|30.3|12|190||ib
Arc B570|26.5|10|150|2981.81|ib
Arc A770|24|16|225||ia
Arc A750|22|8|225||ia
Arc A380|7|6|75||ia
Radeon 780M (integrada)|7|0|0||
Radeon 760M (integrada)|5.8|0|0||
Radeon Vega 8 (integrada)|3|0|0||
Radeon Vega 7 (integrada)|3.9|0|0||
Radeon Vega 11 (integrada)|2.5|0|0||
Intel UHD (integrada)|0.8|0|0||
Sem placa de vídeo (integrada)|1.5|0|0||`;

// nome | nota jogos | nota trabalho | soquete | watts (pico) | preço
const C = `
Ryzen 9 9950X3D2|100|100|AM5|230|7269
Ryzen 9 9950X3D|95.7|96.2|AM5|230|4999.99
Ryzen 7 9850X3D|100|54.8|AM5|162|3499.99
Ryzen 7 9800X3D|97|54.7|AM5|162|2289.99
Ryzen 9 9900X3D|86.9|74.1|AM5|162|3347.91
Ryzen 9 9950X|76.9|93|AM5|230|3688.22
Ryzen 9 9900X|73.9|73.7|AM5|162|
Ryzen 7 9700X|74|45.4|AM5|88|1798.9
Ryzen 5 9600X|72.6|38.2|AM5|88|1499.99
Ryzen 5 9600|71|37|AM5|88|
Ryzen 5 9500F|70|36|AM5|88|
Ryzen 9 7950X3D|83.9|81.8|AM5|162|3847.97
Ryzen 9 7950X|71|84.6|AM5|230|
Ryzen 9 7900X3D|77.1|58.9|AM5|162|
Ryzen 9 7900X|69.2|66|AM5|230|2352.93
Ryzen 9 7900|67|62|AM5|88|2823.52
Ryzen 7 7800X3D|85.6|42.8|AM5|120|1999.99
Ryzen 7 7700X3D|80|40|AM5|120|1834.99
Ryzen 7 7700X|70.6|45|AM5|142|
Ryzen 7 7700|69|42|AM5|88|1879.99
Ryzen 5 7600X3D|80.6|31.8|AM5|88|1599.99
Ryzen 5 7600X|67.3|30.1|AM5|142|1299.99
Ryzen 5 7600|66|29.5|AM5|88|1299.99
Ryzen 5 7500F|65|29|AM5|88|
Ryzen 5 7400F|62|28|AM5|88|
Ryzen 7 8700G|58|42|AM5|88|1897.11
Ryzen 5 8600G|55|30|AM5|88|1280
Ryzen 7 8700F|57|41|AM5|88|
Ryzen 5 8400F|52|28|AM5|88|
Ryzen 5 8500G|50|24|AM5|88|949.99
Ryzen 9 5950X|62|60|AM4|142|
Ryzen 9 5900XT|58|56|AM4|142|
Ryzen 9 5900X|60|47|AM4|142|
Ryzen 7 5800X3D|70|33.3|AM4|105|2199
Ryzen 7 5700X3D|66|30|AM4|105|2450
Ryzen 5 5600X3D|64|24.5|AM4|105|
Ryzen 7 5800XT|58|35|AM4|142|1843.26
Ryzen 7 5800X|58|34|AM4|142|1548.9
Ryzen 7 5700X|55|29.5|AM4|76|1089.99
Ryzen 7 5700G|47|29|AM4|88|1349
Ryzen 7 5700|47|29|AM4|88|1116.24
Ryzen 5 5600XT|56|25|AM4|76|1279
Ryzen 5 5600X|55|25|AM4|76|849
Ryzen 5 5600|54|24.5|AM4|76|688
Ryzen 5 5600F|52|24|AM4|76|
Ryzen 5 5600GT|45|24|AM4|88|1223.9
Ryzen 5 5600G|45|23.5|AM4|88|1400
Ryzen 5 5500|46|21.9|AM4|88|509
Ryzen 3 5300G|40|14|AM4|88|
Ryzen 9 3950X|49|52|AM4|142|
Ryzen 9 3900XT|49|41|AM4|142|
Ryzen 7 3800XT|48|30|AM4|142|
Ryzen 5 3600XT|46|21.5|AM4|128|
Ryzen 9 3900X|48|40|AM4|142|
Ryzen 7 3800X|47|29|AM4|142|
Ryzen 7 3700X|46|27|AM4|88|
Ryzen 5 3600X|45|21|AM4|128|
Ryzen 5 3600|44|20.5|AM4|88|635
Ryzen 5 3500X|42|16|AM4|88|
Ryzen 5 3500|40|15|AM4|88|
Ryzen 5 4600G|40|20|AM4|88|899
Ryzen 5 4500|38|18|AM4|88|
Ryzen 3 4100|33|12|AM4|65|
Ryzen 3 4300G|34|12.5|AM4|88|
Ryzen 3 3300X|42|14|AM4|88|
Ryzen 3 3100|36|13|AM4|88|
Ryzen 5 3400G|28|11|AM4|88|
Ryzen 5 3350G|28|11|AM4|88|
Ryzen 3 3200G|24|8.5|AM4|65|407.43
Ryzen 7 2700X|37|22|AM4|105|
Ryzen 7 2700|35|20|AM4|65|
Ryzen 5 2600X|34|17|AM4|95|
Ryzen 5 2600|33|16|AM4|65|
Ryzen 5 2400G|24|10|AM4|65|
Ryzen 3 2200G|21|7.5|AM4|65|
Ryzen 7 1800X|32|19|AM4|95|
Ryzen 7 1700X|31|18.5|AM4|95|
Ryzen 7 1700|30|18|AM4|65|
Ryzen 5 1600X|30|14.5|AM4|95|
Ryzen 5 1600|29|14|AM4|65|
Ryzen 5 1500X|26|10|AM4|65|
Ryzen 5 1400|24|9|AM4|65|
Ryzen 3 1300X|21|7.5|AM4|65|
Ryzen 3 1200|19|7|AM4|65|
Athlon 3000G|13|4|AM4|35|
Athlon 200GE|12|3.6|AM4|35|
FX-8370|16.5|10.3|AM3+|125|
FX-8350|16|10|AM3+|125|
FX-8320|14.5|9|AM3+|125|
FX-8300|15|9|AM3+|95|
FX-6300|13|7|AM3+|95|
FX-6350|14|7.4|AM3+|125|
FX-6100|11.5|6|AM3+|95|
FX-4300|11|5|AM3+|95|
Core Ultra 9 285K|71.8|85.3|LGA1851|250|3999.99
Core Ultra 9 285|70|78|LGA1851|182|
Core Ultra 7 270K Plus|77.5|91.9|LGA1851|250|
Core Ultra 7 265K|70.3|75.9|LGA1851|250|1999.99
Core Ultra 7 265|66|68|LGA1851|182|
Core Ultra 5 250K Plus|73.3|68.2|LGA1851|159|1399.99
Core Ultra 5 245K|67.1|53.6|LGA1851|159|1399.99
Core Ultra 5 235|63|42|LGA1851|121|
Core Ultra 5 225|62.5|36.7|LGA1851|121|699.99
Core i9-14900K|78.2|80.7|LGA1700|253|2789.89
Core i9-14900|74|66|LGA1700|219|2823.52
Core i7-14700K|76.4|72.2|LGA1700|253|2686.98
Core i7-14700|72|62|LGA1700|219|2566
Core i5-14600K|72.8|51.9|LGA1700|181|1399.99
Core i5-14500|62|41|LGA1700|154|
Core i5-14400|58|31.4|LGA1700|148|1139.99
Core i3-14100|53|19.2|LGA1700|110|650
Core i9-13900K|76.8|77.9|LGA1700|253|
Core i9-13900|73|65|LGA1700|219|
Core i7-13700K|75.8|64.5|LGA1700|253|1999
Core i7-13700|70|55|LGA1700|219|1999
Core i5-13600K|70.9|48.3|LGA1700|181|2875.81
Core i5-13500|61|40|LGA1700|154|
Core i5-13400|58|32|LGA1700|148|1529.87
Core i3-13100|52|18.5|LGA1700|89|683
Core i9-12900K|68|56|LGA1700|241|1999.99
Core i9-12900|65|50|LGA1700|202|
Core i7-12700K|65.8|49.9|LGA1700|190|1853.01
Core i7-12700|63|44|LGA1700|180|1499.99
Core i5-12600K|60.8|38|LGA1700|150|1099.99
Core i5-12600|58|25.5|LGA1700|117|
Core i5-12500|57|25|LGA1700|117|1099
Core i5-12400|56|24|LGA1700|117|965.98
Core i3-12300|51|17.5|LGA1700|89|
Core i3-12100|50|17|LGA1700|89|499.99
Core i9-11900K|58|33|LGA1200|250|
Core i9-11900|56.5|31|LGA1200|200|
Core i7-11700K|56.5|31|LGA1200|250|
Core i7-11700|55|29|LGA1200|180|
Core i5-11600K|53|24|LGA1200|182|
Core i5-11600|52.5|23|LGA1200|154|
Core i5-11500|51.5|22|LGA1200|154|
Core i5-11400|50|21|LGA1200|154|700
Core i9-10900K|56|34|LGA1200|250|
Core i9-10900|54|31|LGA1200|200|
Core i9-10850K|55.5|33.5|LGA1200|250|
Core i7-10700K|54|28|LGA1200|229|
Core i7-10700|52|26|LGA1200|180|
Core i5-10600K|49|20|LGA1200|182|
Core i5-10600|47.5|19|LGA1200|134|
Core i5-10500|47|18.5|LGA1200|134|
Core i5-10400|46|18|LGA1200|134|
Core i3-10300|42|13.3|LGA1200|90|
Core i3-10105|40.5|12.8|LGA1200|90|
Core i3-10100|40|12.5|LGA1200|90|
Core i9-9900K|55|27|LGA1151 (8ª/9ª ger.)|160|
Core i9-9900|53|25|LGA1151 (8ª/9ª ger.)|130|
Core i7-9700K|50|21|LGA1151 (8ª/9ª ger.)|140|
Core i7-9700|48|20|LGA1151 (8ª/9ª ger.)|120|
Core i5-9600K|43|15.5|LGA1151 (8ª/9ª ger.)|120|
Core i5-9600|42|15|LGA1151 (8ª/9ª ger.)|100|
Core i5-9500|41|14.5|LGA1151 (8ª/9ª ger.)|85|
Core i5-9400|40|14|LGA1151 (8ª/9ª ger.)|90|
Core i3-9350K|35|10.5|LGA1151 (8ª/9ª ger.)|91|
Core i3-9100|33|9.5|LGA1151 (8ª/9ª ger.)|65|
Core i7-8700K|48|19|LGA1151 (8ª/9ª ger.)|130|
Core i7-8700|46|18|LGA1151 (8ª/9ª ger.)|120|
Core i5-8600K|42|15|LGA1151 (8ª/9ª ger.)|115|
Core i5-8600|41|14.5|LGA1151 (8ª/9ª ger.)|90|
Core i5-8500|40|14|LGA1151 (8ª/9ª ger.)|85|
Core i5-8400|39|13.5|LGA1151 (8ª/9ª ger.)|80|
Core i3-8350K|33|10|LGA1151 (8ª/9ª ger.)|91|
Core i3-8300|32|9.5|LGA1151 (8ª/9ª ger.)|62|
Core i3-8100|31|9|LGA1151 (8ª/9ª ger.)|65|
Core i7-7700K|40|13|LGA1151 (6ª/7ª ger.)|110|
Core i7-7700|37|12|LGA1151 (6ª/7ª ger.)|80|
Core i5-7600K|32|9.5|LGA1151 (6ª/7ª ger.)|91|
Core i5-7600|30.5|9|LGA1151 (6ª/7ª ger.)|65|
Core i5-7500|29|8.5|LGA1151 (6ª/7ª ger.)|65|
Core i5-7400|27|8|LGA1151 (6ª/7ª ger.)|65|
Core i3-7350K|23.5|6.2|LGA1151 (6ª/7ª ger.)|60|
Core i3-7300|22|5.7|LGA1151 (6ª/7ª ger.)|51|
Core i3-7100|21|5.5|LGA1151 (6ª/7ª ger.)|51|
Pentium G4560|17|4.2|LGA1151 (6ª/7ª ger.)|54|
Core i7-6700K|36|12|LGA1151 (6ª/7ª ger.)|105|
Core i7-6700|33|11|LGA1151 (6ª/7ª ger.)|75|
Core i5-6600K|29|8.5|LGA1151 (6ª/7ª ger.)|91|
Core i5-6600|27.5|8|LGA1151 (6ª/7ª ger.)|65|
Core i5-6500|26|7.5|LGA1151 (6ª/7ª ger.)|65|
Core i5-6400|24|7|LGA1151 (6ª/7ª ger.)|65|
Core i3-6100|19|5|LGA1151 (6ª/7ª ger.)|51|
Core i7-4790K|30|10|LGA1150|100|
Core i7-4790|28|9.5|LGA1150|84|
Core i7-4770K|28|9.4|LGA1150|84|
Core i7-4770|27|9|LGA1150|84|
Core i5-4690K|24|7|LGA1150|88|
Core i5-4690|23|6.7|LGA1150|84|
Core i5-4670K|23|6.7|LGA1150|84|
Core i5-4670|22.5|6.6|LGA1150|84|
Core i5-4590|22|6.5|LGA1150|84|
Core i5-4570|21.5|6.3|LGA1150|84|
Core i5-4460|20|6|LGA1150|84|
Core i5-4440|19.5|5.8|LGA1150|84|
Core i5-4430|19|5.7|LGA1150|84|
Core i3-4170|17|4.5|LGA1150|54|
Core i3-4160|16.8|4.4|LGA1150|54|
Core i3-4150|16.5|4.3|LGA1150|54|
Core i3-4130|16|4.2|LGA1150|54|
Core i7-3770K|24.5|8|LGA1155|77|
Core i7-3770|23|7.5|LGA1155|77|
Core i5-3570K|19|5.8|LGA1155|77|
Core i5-3570|18|5.5|LGA1155|77|
Core i5-3470|17|5|LGA1155|77|
Core i5-3450|16.5|4.9|LGA1155|77|
Core i5-3330|16|4.7|LGA1155|77|
Core i3-3240|12.5|3.3|LGA1155|55|
Core i3-3220|12|3.2|LGA1155|55|
Core i7-2700K|20.5|6.5|LGA1155|95|
Core i7-2600K|20|6.3|LGA1155|95|
Core i7-2600|19|6|LGA1155|95|
Core i5-2500K|16|4.8|LGA1155|95|
Core i5-2500|15|4.5|LGA1155|95|
Core i5-2400|14|4.2|LGA1155|95|
Core i5-2320|13.5|4|LGA1155|95|
Core i5-2310|13|3.9|LGA1155|95|
Core i5-2300|13|3.9|LGA1155|95|
Core i3-2120|10.5|2.7|LGA1155|65|
Core i3-2100|10|2.6|LGA1155|65|
Xeon E5-2690 v4|31|35|LGA2011-3|135|
Xeon E5-2680 v4|30|33|LGA2011-3|120|
Xeon E5-2690 v3|28|28|LGA2011-3|135|
Xeon E5-2678 v3|28|26|LGA2011-3|120|
Xeon E5-2670 v3|27|27|LGA2011-3|120|
Xeon E5-2666 v3|29|24|LGA2011-3|135|
Xeon E5-2650 v4|27|26|LGA2011-3|105|
Xeon E5-2650 v3|25|21|LGA2011-3|105|
Xeon E5-2640 v4|26|19|LGA2011-3|90|
Xeon E5-2620 v4|23|15|LGA2011-3|85|
Xeon E5-2640 v3|25|18|LGA2011-3|90|
Xeon E5-2620 v3|22|13|LGA2011-3|85|`;

const num = v => (v === '' || v == null ? null : +v);
export const GPUS = G.trim().split('\n').map(l => {
  const [name, s, vram, w, p, serie] = l.split('|');
  const brand = /^(RTX|GTX|GT )/.test(name) ? 'NVIDIA' : /^(RX|R\d|HD) |Radeon/.test(name) ? 'AMD' : /Arc|Intel/.test(name) ? 'Intel' : '';
  return { name, score: +s, vram: +vram, w: +w, price: num(p), serie, brand, igpu: /integrada/.test(name) };
});
export const CPUS = C.trim().split('\n').map(l => {
  const [name, s, mt, socket, w, p] = l.split('|');
  return { name, score: +s, mt: +mt, socket, w: +w, price: num(p), brand: /Ryzen|Athlon|FX/.test(name) ? 'AMD' : 'Intel' };
});

// Memória aceita por soquete e placa-mãe de entrada boa, quando há preço de referência.
export const SOCKETS = {
  'AM5': { ram: ['DDR5'], board: 'Placa-mãe B650', price: 589, wiki: 'Socket AM5' },
  'AM4': { ram: ['DDR4'], board: 'Placa-mãe B550', price: 502.55, wiki: 'Socket AM4' },
  'LGA1851': { ram: ['DDR5'], board: 'Placa-mãe B860', price: null, wiki: 'LGA 1851' },
  'LGA1700': { ram: ['DDR5', 'DDR4'], board: 'Placa-mãe B760', price: 590, wiki: 'LGA 1700' },
  'LGA1200': { ram: ['DDR4'], board: 'Placa-mãe B560', price: null, wiki: 'LGA 1200' },
  'LGA1151 (8ª/9ª ger.)': { ram: ['DDR4'], board: 'Placa-mãe B365', price: null, wiki: 'LGA 1151' },
  'LGA1151 (6ª/7ª ger.)': { ram: ['DDR4', 'DDR3'], board: 'Placa-mãe B250', price: null, wiki: 'LGA 1151' },
  'LGA1150': { ram: ['DDR3'], board: 'Placa-mãe B85', price: null, wiki: 'LGA 1150' },
  'LGA1155': { ram: ['DDR3'], board: 'Placa-mãe B75', price: null, wiki: 'LGA 1155' },
  'LGA2011-3': { ram: ['DDR4', 'DDR3'], board: 'Placa-mãe X99', price: null, wiki: 'LGA 2011' },
  'AM3+': { ram: ['DDR3'], board: 'Placa-mãe 970', price: null, wiki: 'Socket AM3+' },
};

export const RAM_KITS = [
  { type: 'DDR3', gb: 16, name: '16 GB DDR3 (2x8)', price: null },
  { type: 'DDR4', gb: 16, name: '16 GB DDR4 (2x8)', price: 719.93 },
  { type: 'DDR4', gb: 32, name: '32 GB DDR4 (2x16)', price: 2239 },
  { type: 'DDR4', gb: 64, name: '64 GB DDR4 (2x32)', price: null },
  { type: 'DDR5', gb: 16, name: '16 GB DDR5', price: 2259 },
  { type: 'DDR5', gb: 32, name: '32 GB DDR5 (2x16)', price: 4874 },
  { type: 'DDR5', gb: 64, name: '64 GB DDR5 (2x32)', price: 9399.99 },
];
export const STORAGE = [
  { name: 'SSD SATA 480 GB', kind: 'sata', gb: 480, price: 479 },
  { name: 'SSD NVMe 500 GB', kind: 'nvme', gb: 500, price: 595 },
  { name: 'SSD NVMe 1 TB', kind: 'nvme', gb: 1000, price: 1091 },
  { name: 'SSD NVMe 1 TB rápido (7.000 MB/s)', kind: 'nvme', gb: 1000, fast: true, price: 1534 },
  { name: 'SSD NVMe 2 TB', kind: 'nvme', gb: 2000, price: 2100 },
];
export const PSUS = [
  { name: 'Fonte 550 W 80 Plus Bronze', w: 550, price: 249 },
  { name: 'Fonte 650 W Gold', w: 650, price: 349 },
  { name: 'Fonte 750 W Gold', w: 750, price: 399.99 },
  { name: 'Fonte 850 W Gold', w: 850, price: 464.99 },
  { name: 'Fonte 1000 W Gold', w: 1000, price: 763.57 },
  { name: 'Fonte 1200 W Gold', w: 1200, price: null },
];
export const COOLERS = [
  { id: 'box', name: 'Cooler original (box)', w: 90, form: 'box' },
  { id: 'air', name: 'Air cooler de uma torre', w: 160, form: 'air' },
  { id: 'dual', name: 'Air cooler de torre dupla', w: 230, form: 'dual' },
  { id: 'aio240', name: 'Water cooler 240 mm', w: 240, form: 'aio' },
  { id: 'aio360', name: 'Water cooler 360 mm', w: 300, form: 'aio' },
];
export const MONITORS = [
  { name: 'Monitor 24" Full HD 180 Hz', res: '1080p', hz: 180, price: 795 },
  { name: 'Monitor 24" Full HD 240 Hz', res: '1080p', hz: 240, price: 1069 },
  { name: 'Monitor 27" Quad HD 180 Hz', res: '1440p', hz: 180, price: 1099 },
  { name: 'Monitor 27" Quad HD 240 Hz', res: '1440p', hz: 240, price: null },
  { name: 'Monitor 27" 4K 160 Hz', res: '4K', hz: 160, price: null },
];

// k = fps em 1080p alto por ponto de nota da GPU; cpu = fps que a melhor CPU de jogos entrega.
// type: comp (competitivo, busca o Hz do monitor) ou hist (campanha, mira até 90 fps).
export const GAMES = [
  { id: 'cs2', name: 'Counter-Strike 2', k: 8.5, cpu: 560, ram: 16, vram: 6, gb: 85, type: 'comp' },
  { id: 'valorant', name: 'Valorant', k: 15, cpu: 800, ram: 8, vram: 4, gb: 40, type: 'comp' },
  { id: 'lol', name: 'League of Legends', k: 14, cpu: 500, ram: 8, vram: 3, gb: 25, type: 'comp' },
  { id: 'fortnite', name: 'Fortnite', k: 4.2, cpu: 420, ram: 16, vram: 8, gb: 60, type: 'comp' },
  { id: 'warzone', name: 'Call of Duty: Warzone', k: 3.8, cpu: 330, ram: 16, vram: 8, gb: 150, type: 'comp' },
  { id: 'bf6', name: 'Battlefield 6', k: 3, cpu: 280, ram: 16, vram: 8, gb: 100, type: 'comp' },
  { id: 'apex', name: 'Apex Legends', k: 5.2, cpu: 400, ram: 16, vram: 6, gb: 90, type: 'comp' },
  { id: 'rivals', name: 'Marvel Rivals', k: 2.7, cpu: 270, ram: 16, vram: 8, gb: 100, type: 'comp' },
  { id: 'overwatch', name: 'Overwatch', k: 7, cpu: 500, ram: 16, vram: 6, gb: 60, type: 'comp' },
  { id: 'pubg', name: 'PUBG: Battlegrounds', k: 4.5, cpu: 340, ram: 16, vram: 6, gb: 50, type: 'comp' },
  { id: 'rocket', name: 'Rocket League', k: 11, cpu: 600, ram: 8, vram: 4, gb: 25, type: 'comp' },
  { id: 'fc', name: 'EA Sports FC', k: 6, cpu: 330, ram: 12, vram: 6, gb: 100, type: 'comp' },
  { id: 'gtav', name: 'GTA V / FiveM', k: 5, cpu: 210, ram: 16, vram: 6, gb: 110, type: 'hist' },
  { id: 'minecraft', name: 'Minecraft', k: 11, cpu: 450, ram: 8, vram: 3, gb: 5, type: 'hist' },
  { id: 'mineshader', name: 'Minecraft com shaders', k: 3, cpu: 260, ram: 16, vram: 6, gb: 10, type: 'hist' },
  { id: 'roblox', name: 'Roblox', k: 12, cpu: 400, ram: 8, vram: 2, gb: 5, type: 'hist' },
  { id: 'cyberpunk', name: 'Cyberpunk 2077', k: 2.6, cpu: 230, ram: 16, vram: 8, gb: 80, type: 'hist' },
  { id: 'fh6', name: 'Forza Horizon 6', k: 3.8, cpu: 245, ram: 16, vram: 8, gb: 150, type: 'hist' },
  { id: 're9', name: 'Resident Evil Requiem', k: 2.7, cpu: 260, ram: 16, vram: 8, gb: 80, type: 'hist' },
  { id: 'rdr2', name: 'Red Dead Redemption 2', k: 3, cpu: 220, ram: 12, vram: 6, gb: 150, type: 'hist' },
  { id: 'elden', name: 'Elden Ring', k: 2.7, cpu: 160, ram: 16, vram: 6, gb: 60, type: 'hist', cap: 60 },
  { id: 'wukong', name: 'Black Myth: Wukong', k: 1.9, cpu: 190, ram: 16, vram: 8, gb: 130, type: 'hist' },
  { id: 'hogwarts', name: 'Hogwarts Legacy', k: 2.4, cpu: 170, ram: 16, vram: 8, gb: 85, type: 'hist' },
  { id: 'bg3', name: "Baldur's Gate 3", k: 3.3, cpu: 170, ram: 16, vram: 8, gb: 150, type: 'hist' },
  { id: 'mhwilds', name: 'Monster Hunter Wilds', k: 1.8, cpu: 160, ram: 16, vram: 8, gb: 80, type: 'hist' },
  { id: 'ets2', name: 'Euro Truck Simulator 2', k: 5, cpu: 220, ram: 12, vram: 4, gb: 30, type: 'hist' },
];
// gpu / mt = notas confortáveis para o trabalho
export const WORKS = [
  { id: 'office', name: 'Estudo e escritório', gpu: 0.5, mt: 8, ram: 16, vram: 0, gb: 240 },
  { id: 'dev', name: 'Programação', gpu: 0.8, mt: 28, ram: 32, vram: 0, gb: 500 },
  { id: 'design', name: 'Photoshop e design', gpu: 10, mt: 24, ram: 32, vram: 6, gb: 500 },
  { id: 'video', name: 'Edição de vídeo Full HD', gpu: 20, mt: 29, ram: 32, vram: 8, gb: 1000 },
  { id: 'video4k', name: 'Edição de vídeo 4K', gpu: 40, mt: 50, ram: 64, vram: 12, gb: 2000 },
  { id: 'stream', name: 'Live e streaming', gpu: 25, mt: 29, ram: 32, vram: 8, gb: 500 },
  { id: 'cad', name: 'AutoCAD, Revit e SketchUp', gpu: 20, mt: 30, ram: 32, vram: 8, gb: 500 },
  { id: '3d', name: 'Blender e 3D', gpu: 43, mt: 50, ram: 64, vram: 12, gb: 1000 },
  { id: 'music', name: 'Produção musical', gpu: 0.8, mt: 28, ram: 32, vram: 0, gb: 1000 },
  { id: 'ai', name: 'IA no próprio PC', gpu: 43, mt: 30, ram: 64, vram: 16, gb: 1000 },
];
export const RES = { '1080p': { f: 1, name: 'Full HD' }, '1440p': { f: 0.72, name: 'Quad HD' }, '4K': { f: 0.42, name: '4K' } };

export const PARTS = ['cpu', 'cooler', 'ram', 'board', 'gpu', 'ssd', 'psu', 'monitor'];
export const PART_INFO = {
  cpu: { name: 'Processador', host: 'ohm', role: 'Faz as contas do jogo e dos programas. Quando é fraco, o fps trava num teto mesmo com placa de vídeo boa.', tips: ['O soquete tem que ser o mesmo da placa-mãe.', 'Placa-mãe antiga costuma pedir atualização de BIOS antes de aceitar um processador mais novo.', 'Modelos com F no final (Intel) não têm vídeo integrado.'] },
  gpu: { name: 'Placa de vídeo', host: 'ohm', role: 'Desenha a imagem. É a peça que mais muda o fps na maioria dos jogos.', tips: ['Meça o espaço no gabinete e compare com o comprimento da placa.', 'Confira se a fonte tem os conectores de energia que a placa pede.', 'Para resolução maior que Full HD, prefira 12 GB de memória ou mais.'] },
  ram: { name: 'Memória RAM', host: 'fita', role: 'Guarda o que está aberto agora. Quando falta, o PC engasga e o jogo dá travadinhas.', tips: ['DDR4 não encaixa em placa-mãe DDR5, e o contrário também não.', 'Dois pentes iguais rendem mais que um sozinho.', 'Depois de instalar, ative o perfil XMP ou EXPO na BIOS.'] },
  board: { name: 'Placa-mãe', host: 'fita', role: 'Liga tudo. Ela decide quais processadores e memórias você pode usar.', tips: ['Só troque se for mudar de geração de processador ou se faltar encaixe.', 'Confira o tamanho (ATX, Micro-ATX) com o seu gabinete.', 'Procure a lista de processadores compatíveis no site do fabricante.'] },
  ssd: { name: 'Armazenamento', host: 'fita', role: 'Onde ficam o Windows, os jogos e os arquivos. Muda o tempo de abrir tudo, não o fps.', tips: ['Antes de comprar um NVMe, confira se a placa-mãe tem encaixe M.2 livre.', 'Deixe uns 15% do espaço livre para ele não perder velocidade.', 'O HD antigo pode continuar no PC para guardar arquivos.'] },
  psu: { name: 'Fonte', host: 'pino', role: 'Alimenta todas as peças. Uma fonte ruim pode desligar o PC no meio do jogo ou queimar peças.', tips: ['Potência não é tudo: prefira 80 Plus Bronze ou melhor, de marca conhecida.', 'Nunca misture cabos de fontes modulares diferentes.', 'Deixe folga para a próxima placa de vídeo.'] },
  cooler: { name: 'Refrigeração', host: 'pino', role: 'Tira o calor do processador. Quando esquenta demais, ele reduz a velocidade sozinho.', tips: ['Confira a altura máxima do cooler que cabe no gabinete.', 'Troque a pasta térmica quando instalar.', 'Antes de comprar outro, limpe a poeira: às vezes já resolve.'] },
  monitor: { name: 'Monitor', host: 'pino', role: 'Mostra o resultado. Um monitor de 60 Hz só mostra 60 quadros por segundo, mesmo se o PC fizer 200.', tips: ['Depois de ligar, escolha a taxa máxima (Hz) nas configurações do Windows.', 'Use DisplayPort para taxas altas.', 'Quad HD pede bem mais da placa de vídeo que Full HD.'] },
};
export const SERIE_WIKI = { n50: 'GeForce RTX 50 series', n40: 'GeForce RTX 40 series', n30: 'GeForce RTX 30 series', n20: 'GeForce RTX 20 series', n16: 'GeForce GTX 16 series', n10: 'GeForce 10 series', n9: 'GeForce 900 series', n7: 'GeForce 700 series', n6: 'GeForce 600 series', a300: 'Radeon 300 series', a200: 'Radeon 200 series', a70: 'Radeon HD 7000 series', a9: 'Radeon RX 9000 series', a7: 'Radeon RX 7000 series', a6: 'Radeon RX 6000 series', a5: 'Radeon RX 5000 series', av: 'Radeon RX Vega series', a500: 'Radeon 500 series', a400: 'Radeon 400 series', ib: 'Intel Arc', ia: 'Intel Arc' };
