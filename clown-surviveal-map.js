/* Clown Surviveal run map — approximate reef localities, sampled on the supplied
 * Indo-Pacific map. Range points are illustrative, not exact capture locations.
 * The map's right-hand continuation is required for Central Pacific species.
 * Reference: in-game clownfishGuide, FishBase (Pacificus, Tricinctus, Biaculeatus),
 * and California Academy of Sciences Catalog of Fishes (Barberi, Leucokranos).
 */
(() => {
  "use strict";
  const RANGE_POINTS = {
    "ocellaris": [[723.7,318.7],[720.1,320.6],[717.6,325.2],[720.1,318.0],[719.2,318.3],[736.4,299.2],[738.4,301.0],[740.9,305.8],[738.4,304.8],[744.5,302.4],[637.5,364.2],[648.0,362.8],[647.5,361.3],[640.7,366.5],[647.3,361.7],[661.9,404.1],[660.1,400.6],[660.4,403.8],[659.1,406.0],[660.4,402.6],[720.1,425.7],[720.3,428.9],[723.8,428.9],[721.4,424.0],[722.3,430.6],[615.5,336.5],[607.8,335.6],[615.5,331.6],[613.5,336.6],[614.1,329.4],[663.6,352.0],[671.9,352.8],[673.6,352.6],[674.0,353.4],[668.8,358.4]],
    "percula": [[912.2,463.1],[912.8,463.8],[907.7,465.8],[903.9,466.6],[903.4,470.6],[911.0,476.0],[908.4,481.8],[915.6,483.7],[914.5,483.5],[913.6,479.9],[927.6,427.9],[927.4,428.5],[928.2,428.2],[927.0,427.1],[927.0,426.3],[937.2,411.6],[945.6,405.4],[942.0,410.5],[943.1,405.1],[942.8,412.9],[1000.5,434.7],[998.5,427.4],[996.1,425.1],[1003.0,430.6],[995.8,425.4]],
    "akindynos": [[913.3,468.4],[903.5,467.8],[912.2,468.6],[906.1,471.4],[902.6,469.1],[915.7,478.5],[910.2,478.3],[915.9,484.4],[909.2,478.5],[909.4,482.9],[921.4,493.5],[918.2,492.6],[918.9,499.2],[923.0,490.9],[926.1,498.3],[951.0,514.0],[944.8,516.9],[942.6,514.6],[952.5,517.1],[948.0,514.9],[964.1,552.2],[962.2,553.7],[958.1,553.7],[955.9,550.2],[964.1,553.0]],
    "a fake": [[237.5,412.3],[239.5,416.4],[235.9,411.8],[230.6,414.0],[232.5,413.7],[344.3,500.4],[351.4,495.3],[344.7,497.6],[352.7,497.9],[348.6,497.7],[443.3,325.1],[449.6,325.4],[446.9,334.2],[448.9,333.5],[447.2,324.7],[719.0,423.4],[715.9,428.6],[716.9,424.2],[719.6,425.3],[721.1,429.5],[771.6,314.0],[770.2,314.7],[772.8,313.7],[768.7,309.0],[770.1,304.1],[1115.1,487.7],[1118.0,489.3],[1118.9,490.0],[1116.0,487.4],[1115.0,490.9],[1316.1,482.4],[1315.9,481.8],[1321.0,486.5],[1318.0,482.1],[1314.9,484.2]],
    "sebae": [[317.3,273.0],[324.0,268.1],[320.9,270.8],[319.6,272.7],[316.4,274.2],[259.7,298.0],[263.0,300.2],[264.3,299.3],[260.9,295.0],[266.5,299.0],[437.8,422.8],[440.5,411.9],[436.8,414.3],[444.1,417.8],[436.9,412.7],[478.6,326.1],[472.2,325.9],[479.0,332.5],[477.5,327.4],[471.6,330.1],[581.1,314.4],[581.9,317.9],[574.6,313.4],[583.5,312.3],[582.1,310.9],[610.4,376.1],[600.9,371.3],[609.5,370.2],[600.2,372.3],[609.2,371.1],[645.6,415.8],[649.7,417.2],[648.6,421.1],[650.3,421.2],[649.5,416.5]],
    "akallopisos": [[238.5,399.6],[241.3,401.5],[239.9,399.9],[239.8,401.1],[239.9,402.8],[234.8,414.6],[236.4,422.3],[236.8,415.8],[237.2,418.4],[242.0,417.0],[242.4,455.0],[242.5,445.2],[241.4,444.3],[242.9,455.1],[246.1,453.3],[258.4,480.2],[255.8,476.8],[257.1,480.3],[256.6,479.0],[253.5,482.4],[340.1,397.7],[336.2,393.0],[334.5,400.2],[334.2,401.3],[332.5,398.9],[600.5,375.5],[610.3,375.4],[610.5,375.3],[607.5,376.0],[608.5,368.7],[621.7,395.4],[619.6,396.7],[621.7,394.9],[620.8,395.1],[620.7,394.8]],
    "pacificus": [[1112.0,489.1],[1115.0,484.7],[1121.3,487.1],[1120.0,490.5],[1118.5,487.2],[1145.0,459.0],[1153.7,454.3],[1147.2,458.5],[1148.7,462.7],[1150.5,453.1],[1153.1,509.8],[1157.0,505.7],[1160.5,507.5],[1152.2,511.9],[1151.5,509.8],[1184.8,464.5],[1185.9,461.9],[1186.5,461.1],[1182.5,468.4],[1187.0,468.6]],
    "allardi": [[235.0,408.3],[234.8,406.1],[239.4,403.7],[235.8,410.1],[236.5,406.1],[241.8,420.5],[235.8,411.8],[239.9,421.7],[236.0,418.2],[233.6,413.0],[243.0,445.6],[246.9,447.6],[243.1,450.7],[244.7,452.7],[240.7,453.2],[212.3,510.8],[210.3,507.6],[210.1,511.1],[212.3,510.5],[211.8,515.9],[198.2,546.7],[189.7,544.8],[188.3,548.4],[192.7,541.9],[195.9,549.0]],
    "biaculeatus": [[605.8,324.1],[603.1,324.8],[600.9,328.6],[601.9,325.7],[605.7,326.8],[639.1,367.8],[644.0,370.3],[649.1,364.9],[644.3,371.3],[640.8,368.1],[725.2,422.7],[715.9,426.7],[717.9,421.5],[716.6,423.8],[716.7,423.2],[770.5,303.4],[769.8,314.0],[773.2,313.2],[773.1,306.7],[772.8,308.1],[816.9,395.6],[812.3,391.2],[816.0,391.4],[812.5,396.0],[810.9,388.4],[942.3,412.7],[944.9,406.2],[947.2,409.5],[946.4,408.0],[937.4,411.4],[998.3,441.7],[998.2,442.3],[996.6,439.2],[1002.6,437.7],[998.2,431.3],[904.8,469.1],[909.3,467.0],[905.7,473.3],[904.6,469.6],[906.3,465.2]],
    "chagosensis": [[441.5,418.0],[444.9,418.7],[444.5,419.3],[442.4,417.9],[441.3,418.7],[442.8,405.8],[439.9,406.9],[441.8,404.4],[441.2,406.9],[443.0,409.0],[437.7,413.2],[437.2,411.6],[436.1,411.8],[437.7,412.0],[435.7,411.6]],
    "barberi": [[1111.6,487.5],[1114.4,493.8],[1120.6,489.7],[1119.4,489.9],[1117.5,484.3],[1115.1,499.8],[1118.1,499.1],[1112.7,492.1],[1117.2,497.0],[1120.2,498.6],[1159.1,504.9],[1153.0,505.6],[1155.1,505.2],[1157.4,512.2],[1155.2,513.2],[1186.1,462.6],[1190.7,464.2],[1187.6,466.9],[1179.5,462.6],[1185.8,460.1]],
    "chrysargyrus": [[770.2,214.8],[767.9,214.8],[773.0,210.9],[768.8,220.2],[765.6,216.1],[743.3,228.7],[748.6,235.1],[750.3,235.3],[750.4,227.6],[749.4,226.0],[749.0,248.9],[751.9,251.2],[747.9,248.0],[755.5,250.0],[753.0,245.1],[761.6,293.6],[764.2,294.6],[761.6,293.3],[759.1,288.0],[767.2,290.6],[747.2,306.9],[750.4,309.4],[745.9,310.8],[749.7,307.2],[743.8,308.0],[732.4,331.9],[734.2,334.8],[734.0,334.2],[727.9,331.7],[728.2,330.2]],
    "chrysogaster": [[347.8,502.8],[347.5,501.2],[347.4,502.5],[347.7,504.5],[348.4,502.6],[350.0,506.9],[351.3,505.3],[351.1,506.3],[351.7,505.9],[350.8,504.4],[387.0,500.7],[386.6,499.1],[387.5,500.6],[387.2,499.6],[383.6,502.1]],
    "chrysopterus": [[940.7,407.9],[943.4,409.7],[945.3,410.5],[943.9,411.9],[938.2,408.1],[1004.3,431.6],[997.7,425.8],[996.6,435.7],[995.5,430.1],[999.4,432.8],[940.4,326.7],[938.5,331.0],[946.3,327.4],[941.1,325.7],[936.9,330.0],[1048.8,329.9],[1055.0,326.9],[1051.4,333.7],[1050.0,332.7],[1049.3,325.7],[1048.5,471.2],[1047.6,478.3],[1044.2,477.0],[1049.2,477.6],[1046.2,476.9],[1117.5,423.3],[1123.1,422.3],[1118.5,423.2],[1121.2,423.2],[1125.8,423.6]],
    "bicinctus": [[203.6,194.8],[202.5,196.6],[204.6,198.0],[201.5,193.8],[195.8,194.8],[223.4,247.6],[225.5,245.1],[230.7,243.1],[227.0,243.6],[222.7,240.8],[244.0,278.2],[247.6,273.0],[247.6,282.0],[252.8,273.0],[249.3,281.3],[263.7,295.4],[261.6,300.6],[262.6,301.1],[259.0,294.7],[266.7,297.7],[347.6,212.6],[342.3,214.7],[341.4,213.9],[345.8,218.8],[347.4,212.3],[441.4,415.3],[437.8,418.7],[442.8,419.9],[442.3,416.9],[439.8,420.6]],
    "clarkii": [[233.2,407.5],[239.2,401.6],[238.8,405.4],[241.1,400.5],[232.7,408.7],[333.8,394.1],[330.6,400.8],[340.4,401.6],[334.4,399.1],[339.1,397.8],[445.0,329.0],[447.7,328.4],[446.1,333.5],[442.5,329.4],[443.7,332.8],[604.7,329.5],[601.6,328.4],[607.3,330.7],[606.4,334.0],[610.6,329.4],[647.0,361.8],[649.1,359.6],[648.4,359.6],[644.7,355.5],[644.5,354.9],[719.2,418.4],[720.6,422.4],[720.4,428.8],[722.4,422.9],[716.5,421.2],[764.2,297.5],[764.1,290.6],[760.2,292.4],[763.0,291.4],[762.7,297.9],[777.6,216.2],[778.3,217.2],[773.6,218.5],[775.9,218.2],[776.3,214.4],[907.2,461.8],[904.4,462.3],[909.3,461.2],[905.9,460.3],[900.9,466.1],[1001.6,434.1],[996.4,431.5],[1001.1,428.0],[1002.4,429.0],[1001.8,434.5]],
    "ephippium": [[600.3,318.7],[606.2,320.9],[608.0,319.2],[602.3,318.0],[605.4,310.1],[614.4,336.1],[614.9,330.3],[615.1,338.0],[609.7,335.5],[616.8,337.5],[628.8,357.1],[626.9,358.0],[628.4,358.0],[629.8,362.5],[625.7,358.7],[641.0,367.0],[639.4,369.0],[645.1,370.1],[647.3,360.5],[649.3,365.5],[656.6,415.0],[650.6,416.4],[655.8,419.3],[659.7,410.6],[654.2,417.2],[710.3,401.3],[718.5,404.2],[715.1,408.1],[712.9,409.5],[713.8,407.8]],
    "epigrammata": [[909.5,473.1],[909.2,462.7],[909.9,469.3],[911.3,463.2],[903.5,469.6],[912.7,481.6],[906.6,484.4],[913.4,485.8],[916.3,480.6],[907.0,477.2],[919.4,491.1],[927.2,497.2],[926.2,500.0],[919.7,494.4],[920.3,491.4],[887.9,440.0],[885.7,440.4],[885.7,440.7],[884.1,439.9],[886.4,442.2],[942.7,421.4],[946.3,418.2],[942.8,418.6],[941.4,422.5],[941.6,421.4]],
    "fuscocaudatus": [[336.3,404.4],[335.5,403.0],[334.3,401.6],[336.5,402.6],[335.3,403.7],[339.3,403.2],[338.4,404.4],[337.6,405.8],[338.5,402.4],[338.7,405.0],[322.9,407.3],[321.0,406.5],[322.7,407.7],[321.6,408.8],[319.8,407.9],[279.2,431.4],[276.5,434.5],[276.5,434.6],[278.3,433.2],[280.0,433.6]],
    "frenatus": [[767.2,211.3],[775.9,214.1],[772.3,213.9],[771.8,217.8],[770.6,211.4],[748.6,225.6],[750.0,231.9],[746.2,229.2],[746.3,226.3],[747.7,233.6],[740.4,276.4],[743.4,276.2],[742.9,273.1],[745.1,282.4],[744.2,281.0],[767.5,292.6],[759.0,289.7],[760.6,287.8],[764.1,293.7],[758.4,289.7],[747.8,313.6],[745.9,303.3],[749.8,310.7],[744.5,314.9],[747.7,311.4],[724.5,333.3],[727.7,331.3],[731.4,332.8],[723.8,333.9],[733.2,331.2]],
    "japonicus": [[747.2,226.9],[748.9,231.9],[748.3,232.9],[748.1,234.7],[747.7,232.9],[767.4,213.0],[772.0,218.2],[773.4,210.9],[769.8,212.6],[766.9,212.0],[793.4,201.8],[797.8,200.4],[791.5,206.6],[795.1,207.8],[791.2,199.2],[803.0,193.1],[807.2,190.9],[804.9,182.5],[804.3,190.3],[805.0,186.3]],
    "latifaciatus": [[298.3,447.4],[295.7,446.9],[293.8,447.2],[298.7,454.0],[296.2,447.1],[289.5,459.9],[287.4,460.9],[287.7,459.3],[285.9,455.6],[283.8,458.4],[296.4,484.0],[296.7,487.8],[298.0,482.2],[299.1,479.3],[303.4,480.3],[252.7,517.7],[252.6,518.3],[252.5,517.6],[252.5,518.9],[252.8,518.1]],
    "latezonatus": [[961.7,551.2],[954.7,556.6],[962.3,555.3],[962.7,552.1],[954.4,551.7],[956.6,577.3],[956.6,571.0],[962.6,569.6],[952.9,569.6],[958.5,567.9],[990.4,583.7],[994.2,578.4],[992.9,589.8],[992.5,590.1],[997.3,583.8],[1051.9,564.7],[1045.8,569.7],[1053.9,564.5],[1047.5,568.2],[1045.4,564.0]],
    "maohiensis": [[1318.1,488.5],[1323.4,490.6],[1315.8,488.2],[1316.6,488.9],[1324.0,485.9],[1305.4,480.4],[1310.7,477.7],[1308.9,480.1],[1301.0,480.7],[1304.7,474.0],[1323.3,485.7],[1321.1,487.4],[1322.4,483.3],[1320.8,483.1],[1324.7,482.0],[1265.0,512.8],[1259.0,515.2],[1265.0,511.3],[1257.7,513.5],[1260.5,512.2],[1329.5,468.0],[1332.5,472.2],[1336.0,465.1],[1335.4,466.8],[1328.8,473.1]],
    "melanopus": [[911.9,467.6],[907.7,466.8],[905.6,466.7],[912.5,470.6],[905.6,472.1],[946.9,406.1],[939.1,409.0],[945.3,406.4],[936.2,410.1],[940.3,402.8],[897.3,285.2],[897.0,284.5],[904.5,291.4],[901.0,289.2],[900.4,281.8],[1002.5,429.4],[997.2,426.7],[997.4,426.1],[1002.8,428.4],[993.4,431.5],[1042.5,478.8],[1052.0,476.6],[1049.7,480.9],[1046.2,473.0],[1045.8,479.9],[1179.6,467.3],[1190.7,462.9],[1183.7,466.3],[1182.6,467.7],[1183.9,467.0]],
    "milii": [[810.5,451.4],[811.4,449.8],[811.7,449.0],[815.1,456.5],[819.0,454.3],[794.1,459.9],[792.9,464.8],[789.8,462.6],[786.6,461.9],[787.4,467.8],[773.0,468.2],[773.3,473.9],[774.8,476.4],[774.8,469.0],[771.7,474.4],[847.3,445.4],[849.3,441.4],[853.9,440.7],[850.8,442.4],[853.4,444.2],[883.3,439.5],[882.7,439.8],[888.1,441.3],[888.6,440.6],[884.0,440.5]],
    "leucokranos": [[810.7,378.2],[811.2,375.8],[808.6,379.5],[809.6,377.4],[816.3,382.4],[942.3,409.1],[937.5,409.0],[946.4,410.5],[942.5,403.0],[938.4,409.2],[926.6,426.5],[927.0,429.1],[924.4,427.3],[927.7,428.7],[924.9,424.8],[1004.0,427.9],[997.7,435.2],[996.6,426.6],[999.2,426.4],[997.9,433.1]],
    "mccullochi": [[993.7,582.5],[993.8,585.0],[993.2,584.1],[993.6,582.0],[994.0,583.3],[993.8,581.5],[991.6,582.7],[991.8,582.0],[992.9,584.6],[992.0,583.1]],
        "guanu": [
        [490.0,313.0],
        [489.0,318.0],
        [489.0,324.0],
        [490.0,331.0],
        [492.0,338.0],
        [496.0,341.0],
        [501.0,341.0],
        [506.0,338.0],
        [508.0,333.0],
        [508.0,328.0],
        [505.0,322.0],
        [501.0,317.0],
        [497.0,313.0],
        [494.0,311.0]
    ],
    "nigripes": [[451.6,347.9],[451.6,345.9],[450.3,344.7],[449.7,346.9],[449.6,344.9],[449.3,338.6],[447.8,335.8],[445.3,337.7],[448.1,338.3],[445.1,337.2],[450.7,358.0],[449.6,357.3],[449.0,357.6],[449.9,359.3],[448.0,361.5],[447.3,370.7],[450.2,369.4],[448.7,371.1],[446.4,369.3],[448.6,369.6]],
    "omanensis": [[333.2,265.0],[332.5,267.7],[333.8,260.2],[331.5,269.0],[333.9,262.9],[325.3,268.9],[323.7,268.4],[322.4,270.1],[329.4,266.0],[329.2,268.3],[351.9,249.8],[348.6,249.6],[353.0,249.4],[349.5,247.7],[352.5,250.0],[361.4,239.0],[358.9,240.5],[358.9,240.5],[353.7,246.6],[357.5,243.7]],
    "perideraion": [[773.1,309.2],[774.4,306.4],[774.8,305.7],[774.1,306.8],[774.1,307.3],[647.9,369.2],[638.6,367.2],[647.1,371.2],[643.3,372.5],[645.1,371.2],[717.1,419.6],[717.6,418.5],[721.9,429.2],[722.7,427.1],[723.5,424.0],[814.0,394.1],[816.7,397.8],[820.0,389.5],[814.1,391.8],[815.5,390.3],[907.9,469.4],[908.1,474.8],[914.0,470.9],[911.6,466.9],[913.9,466.4],[1002.9,426.0],[1001.7,427.3],[997.7,431.1],[1001.3,426.3],[996.4,430.1],[1050.6,478.2],[1051.3,485.0],[1053.1,484.0],[1049.8,484.2],[1052.6,487.4]],
    "polymnus": [[769.7,212.9],[766.8,220.7],[768.7,213.4],[772.4,220.8],[767.4,220.1],[761.8,290.1],[764.1,288.2],[763.6,294.0],[762.3,295.0],[763.7,288.5],[647.1,362.2],[647.6,361.9],[640.2,366.8],[647.6,360.8],[641.3,368.1],[662.0,411.2],[660.1,415.1],[660.1,409.6],[661.3,409.9],[660.8,414.4],[716.9,423.2],[718.3,424.1],[724.0,422.4],[716.9,424.7],[720.7,418.9],[820.1,392.4],[816.3,393.8],[811.5,392.0],[811.3,393.4],[819.1,391.3],[926.8,426.9],[927.7,427.5],[926.2,426.0],[928.6,430.5],[923.6,425.6],[997.1,437.7],[998.7,439.8],[995.6,432.1],[1004.5,435.8],[994.2,438.8]],
    "annamensis": [[774.4,218.9],[768.0,212.7],[769.3,210.1],[774.4,212.3],[774.0,216.9],[753.1,228.7],[748.7,228.5],[751.0,231.1],[750.3,227.5],[750.6,225.0],[741.4,271.6],[733.7,278.4],[737.3,276.6],[737.1,278.5],[740.3,274.8],[744.0,308.5],[743.1,309.2],[748.7,307.4],[741.9,312.4],[746.4,311.4],[717.0,327.2],[716.7,328.0],[720.3,330.0],[717.2,331.8],[720.4,328.7],[715.8,409.3],[718.0,407.3],[711.4,407.9],[714.6,409.8],[707.7,406.2]],
    "laticlavius": [[807.6,379.3],[814.7,376.5],[816.3,382.5],[813.4,383.4],[815.4,379.5],[839.1,382.4],[841.7,379.9],[842.3,380.2],[843.5,384.9],[844.3,382.3],[937.9,407.5],[939.7,410.8],[943.7,410.5],[942.0,404.7],[942.2,404.4],[925.0,427.1],[926.5,426.7],[925.1,426.1],[924.4,425.4],[927.2,427.0],[1001.6,427.4],[993.1,431.1],[1001.1,432.9],[1001.9,435.5],[1002.7,434.9]],
    "rubrocinctus": [[811.0,456.7],[811.9,447.3],[811.0,451.2],[812.8,446.9],[809.4,455.9],[785.7,463.0],[793.4,461.3],[791.4,459.2],[787.3,464.9],[794.7,462.7],[778.5,473.6],[771.7,469.2],[776.8,474.8],[770.4,474.6],[775.0,477.0],[735.4,500.2],[739.3,494.2],[733.2,497.2],[738.3,499.5],[742.2,499.7],[704.5,511.1],[701.6,515.6],[709.8,513.1],[707.3,512.6],[705.4,518.8]],
    "sandarancinos": [[770.4,219.2],[772.3,217.0],[774.1,213.6],[768.5,220.3],[772.2,218.3],[772.0,308.8],[769.1,308.6],[765.6,305.8],[769.5,314.1],[774.8,307.6],[638.8,367.2],[637.9,365.1],[639.8,367.4],[637.8,365.5],[645.4,369.2],[720.5,420.4],[718.7,427.8],[719.2,426.7],[718.4,424.8],[719.1,418.6],[812.8,394.9],[810.4,388.1],[817.8,389.0],[809.6,393.5],[810.4,390.8],[774.6,469.2],[773.0,464.6],[773.7,468.9],[774.6,469.7],[774.4,465.0],[938.7,410.2],[940.1,407.5],[938.7,406.4],[944.1,412.9],[944.5,407.5]],
    "snyderi": [[847.0,145.2],[843.8,147.4],[845.8,148.9],[844.7,146.3],[847.5,148.0],[849.4,140.9],[850.3,141.5],[850.7,141.8],[850.6,141.7],[852.8,138.8],[827.0,143.9],[826.0,144.7],[827.9,142.0],[827.1,143.0],[824.2,143.7],[868.1,136.3],[870.1,136.1],[871.9,134.7],[872.1,135.9],[871.4,134.1]],
    "thiellei": [[768.1,310.1],[769.1,307.7],[769.8,307.1],[769.3,307.2],[769.9,309.4],[769.7,313.2],[768.2,310.1],[769.4,313.7],[769.3,313.2],[768.9,309.6],[772.4,302.0],[773.1,300.3],[769.7,301.5],[771.6,300.8],[771.4,302.7]],
    "tricinctus": [[1070.0,327.2],[1071.9,327.8],[1069.9,329.4],[1069.1,326.3],[1069.1,328.2],[1049.5,317.6],[1048.6,317.8],[1046.5,316.2],[1046.3,319.1],[1046.5,318.7],[1060.4,314.6],[1063.5,312.3],[1061.6,315.3],[1063.1,312.3],[1063.4,312.2],[1032.6,299.1],[1033.3,300.3],[1031.3,297.8],[1032.1,296.7],[1033.1,297.6]]
  };
  const WIDTH=1129, HEIGHT=675, EXTENDED_WIDTH=1370;
  const key = name => String(name||'').trim().toLowerCase();
  const sample = (name, avoid) => {
    const pool=RANGE_POINTS[key(name)];
    if(!pool?.length)return null;
    const alternatives=avoid?pool.filter(p=>Math.hypot(p[0]-avoid[0],p[1]-avoid[1])>1):pool;
    const choices=alternatives.length?alternatives:pool;
    return choices[Math.floor(Math.random()*choices.length)];
  };
  function buildRecords(encounters, species){
    const pictures=new Map(species.map(s=>[key(s.name),s.imgs]));
    return encounters.map((entry,index)=>{
      const guessed=entry.guess && entry.guess!=='No guess';
      const secondCorrect=guessed && entry.alternateAnswer && key(entry.alternateAnswer)===key(entry.guess);
      const answer=secondCorrect?entry.alternateAnswer:entry.answer;
      const actual=(secondCorrect?entry.alternateLocation:entry.actualLocation)||sample(answer);
      const correct=guessed && key(answer)===key(entry.guess);
      const alternateAnswer=!correct?entry.alternateAnswer:null;
      const alternate=alternateAnswer?(entry.alternateLocation||sample(alternateAnswer,actual)):null;
      const guess=guessed&&!correct?sample(entry.guess,actual):null;
      const actualImage=(secondCorrect?entry.alternateImage:entry.image)||pictures.get(key(answer))?.[0];
      const alternateImage=entry.alternateImage||pictures.get(key(alternateAnswer))?.[0];
      const guessImage=guessed?pictures.get(key(entry.guess))?.[0]:null;
      return {...entry,index,answer,actual,alternateAnswer,alternate,alternateImage,guessPoint:guess,actualImage,guessImage,
        status:!guessed?'missed':correct?'correct':'wrong'};
    });
  }
  const element=(tag,cls,text)=>{
    const e=document.createElement(tag);
    if(cls)e.className=cls;
    if(text!==undefined)e.textContent=text;
    return e;
  };
  let dispose=()=>{};
  function clear(container){
    dispose();dispose=()=>{};
    container?.replaceChildren();
  }
  function render(container, encounters, species){
    if(!container)return;
    clear(container);
    const records=buildRecords(encounters,species);
    const mapped=records.filter(r=>r.actual||r.alternate);
    const width=mapped.some(r=>r.actual?.[0]>=WIDTH||r.alternate?.[0]>=WIDTH||r.guessPoint?.[0]>=WIDTH)?EXTENDED_WIDTH:WIDTH;
    const toolbar=element('div','cr-map-toolbar');
    const label=element('label','cr-map-label','View ');
    const select=element('select','cr-map-select');
    const dayName=r=>r.special?'Special day after Day '+r.day:'Day '+r.day;
    const all=element('option','','All days');all.value='all';select.append(all);
    for(const r of records){
      const wrongMark = r.status === 'wrong' ? '❌ ' : '';

const opt = element(
    'option',
    '',
    dayName(r) + ' — ' + wrongMark + r.answer +
    (r.alternateAnswer ? ' & ' + r.alternateAnswer : '')
);
      opt.value=String(r.index);select.append(opt);
    }
    label.append(select);
    const controls=element('div','cr-map-controls');
    function control(text,title,fn){
      const b=element('button','cr-map-control',text);b.type='button';b.title=title;b.setAttribute('aria-label',title);b.addEventListener('click',fn);controls.append(b);return b;
    }
    toolbar.append(label,controls);
    const viewport=element('div','cr-map-viewport');viewport.tabIndex=0;
    viewport.setAttribute('aria-label','Results map. Scroll or pinch to zoom; drag or use arrow keys to pan.');
    const plane=element('div','cr-map-plane');plane.style.width=width+'px';plane.style.height=HEIGHT+'px';
    const img=element('img','cr-map-background');img.src='indopac.jpg';img.alt='Indo-Pacific map';img.draggable=false;plane.append(img);
    if(width>WIDTH){
      const extension=element('div','cr-map-extension');
      extension.style.left=WIDTH+'px';extension.style.width=(width-WIDTH)+'px';
      plane.append(extension);
    }
    viewport.append(plane);
    const layers=element('div','cr-map-layers');viewport.append(layers);
    const detail=element('div','cr-map-detail','Select a marker or a day to see the species and guess.');
    detail.setAttribute('aria-live','polite');
    
    const note = element(
    'p',
    'cr-map-note',
    'Illustrative range locations, not photo locations.'
);
    container.append(toolbar, viewport, note);
    if(!mapped.length)detail.textContent='No clown encounters were recorded.';
    const items=[];
    let selected='all',active=null,scale=1,minScale=1,offsetX=0,offsetY=0,initialized=false,frame=0;
    const size=()=>({w:viewport.clientWidth,h:viewport.clientHeight});
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
    function clampOffsets(){
      const {w,h}=size();
      const constrain=(off,space,mapSpace)=>mapSpace<=space?(space-mapSpace)/2:clamp(off,space-mapSpace,0);
      offsetX=constrain(offsetX,w,width*scale);offsetY=constrain(offsetY,h,HEIGHT*scale);
    }
    function showDetail(r) {
    active = r.index;
    requestDraw();
}
        function marker(r,point,isGuess){
      const b=element('button','cr-map-marker '+(isGuess?'cr-map-guess':'cr-map-actual')+' cr-map-'+r.status);

      // Keep red outlines on incorrect guesses,
      // even when the markers are not selected.
      if(r.status === 'wrong'){
        b.style.setProperty('border-color', '#ff3333', 'important');
      }

      b.type='button';const name=isGuess?r.guess:r.answer;
      const title=dayName(r)+' · '+(isGuess?'Guessed: ':'Actual: ')+name;
      b.title=title;b.setAttribute('aria-label',title);
      const photo=isGuess?r.guessImage:r.actualImage;
      const fallback=element('span','cr-map-marker-fallback',String(name||'?').slice(0,2).toUpperCase());
      b.append(fallback);
      if(photo){
        const icon=element('img','cr-map-marker-img');icon.src=photo;icon.alt='';icon.draggable=false;
        icon.addEventListener('error',()=>icon.remove(),{once:true});b.append(icon);
      }
      if(!isGuess)b.append(element('span','cr-map-day-badge',r.special?'S':String(r.day)));
      const nameLabel = element(
    'span',
    'cr-map-marker-name'
);

if (isGuess) {
    const guessPrefix = element(
        'span',
        'cr-map-guess-prefix',
        'your guess: '
    );

    nameLabel.append(guessPrefix);
}

nameLabel.append(document.createTextNode(name));

b.append(nameLabel);
      b.addEventListener('click', () => {
    if (suppressClick) return;

    if (active === r.index) {
        active = null;
        requestDraw();
    } else {
        showDetail(r);
    }
});
      layers.append(b);
      return {node:b,point};
    }
    for(const r of mapped){
      const guess=r.guessPoint?marker(r,r.guessPoint,true):null;
      const actual=r.actual?marker(r,r.actual,false):null;
      const alternate=r.alternate?marker({...r,answer:r.alternateAnswer,actualImage:r.alternateImage},r.alternate,false):null;
      const links=[];
      for(const target of [actual,alternate]){
        if(!target||!guess)continue;
        const line=element('div','cr-map-line '+r.status);
        layers.prepend(line);
        links.push({line,target});
      }
      items.push({r,guess,actual,alternate,links});
    }
    function draw() {
    frame = 0;

    const { w, h } = size();
    if (!w || !h) return;

    clampOffsets();

    plane.style.transform =
        'translate(' + offsetX + 'px,' +
        offsetY + 'px) scale(' + scale + ')';

    const screen = p => [
        offsetX + p[0] * scale,
        offsetY + p[1] * scale
    ];

    const dots = [];
    const positions = new Map();

    // Collect all visible markers.
    for (const item of items) {
        const visible =
            selected === 'all' ||
            String(item.r.index) === selected;

        for (const marker of [item.actual, item.alternate, item.guess]) {
            if (!marker) continue;

            const [x, y] = screen(marker.point);

            marker.node.hidden =
                !visible ||
                x < -45 || y < -45 ||
                x > w + 45 || y > h + 45;

            marker.node.classList.toggle(
                'cr-map-highlight',
                active === item.r.index
            );

            const radius =
                marker === item.guess ? 12.5 :
                item.r.status === 'missed' ? 26 : 19;

            const dot = {
                marker,
                x,
                y,
                originalX: x,
                originalY: y,
                radius
            };

            positions.set(marker, dot);

            if (!marker.node.hidden) {
                dots.push(dot);
            }
        }
    }

    // Gently separate overlapping markers.
    for (let pass = 0; pass < 6; pass++) {
        for (let i = 0; i < dots.length; i++) {
            for (let j = i + 1; j < dots.length; j++) {
                const a = dots[i];
                const b = dots[j];

                let dx = b.x - a.x;
                let dy = b.y - a.y;
                let distance = Math.hypot(dx, dy);

                // Allow a small amount of overlap.
                const minimum =
                    (a.radius + b.radius) * 0.88;

                if (distance >= minimum) continue;

                if (distance < 0.001) {
                    dx = 1;
                    dy = 0;
                    distance = 1;
                }

                const push = (minimum - distance) / 2;

                const px = dx / distance * push;
                const py = dy / distance * push;

                a.x -= px;
                a.y -= py;

                b.x += px;
                b.y += py;
            }
        }

        // Limit displacement from the true location.
        for (const dot of dots) {
            const dx = dot.x - dot.originalX;
            const dy = dot.y - dot.originalY;
            const distance = Math.hypot(dx, dy);

            const maxDisplacement = 45;

            if (distance > maxDisplacement) {
                dot.x = dot.originalX +
                    dx / distance * maxDisplacement;

                dot.y = dot.originalY +
                    dy / distance * maxDisplacement;
            }
        }
    }

    // Apply marker positions.
    for (const dot of positions.values()) {
        dot.marker.node.style.left = dot.x + 'px';
        dot.marker.node.style.top = dot.y + 'px';
    }

    // Connect the adjusted marker positions.
    for (const item of items) {
        for(const {line,target} of item.links){
            const a=positions.get(target), b=positions.get(item.guess);
            const visible=selected==='all'||String(item.r.index)===selected;
            const dx=b.x-a.x, dy=b.y-a.y;
            line.hidden=!visible;
            line.style.left=a.x+'px';
            line.style.top=a.y+'px';
            line.style.width=Math.hypot(dx,dy)+'px';
            line.style.transform='rotate('+Math.atan2(dy,dx)+'rad)';
        }
    }
}
    function requestDraw(){if(!frame)frame=requestAnimationFrame(draw);}
    function reset(){
      cancelZoom();
      const {w,h}=size();if(!w||!h)return;
      minScale=Math.min(w/width,h/HEIGHT);
      scale=minScale;offsetX=(w-width*scale)/2;offsetY=(h-HEIGHT*scale)/2;
      initialized=true;requestDraw();
    }
    let zoomFrame = 0;
let targetScale = null;

function cancelZoom() {
    cancelAnimationFrame(zoomFrame);
    zoomFrame = 0;
    targetScale = null;
}

function zoomAt(factor, x, y, instant = false) {
    const previousTarget = targetScale ?? scale;

    cancelZoom();

    const startScale = scale;
    const endScale = clamp(
        (instant ? scale : previousTarget) * factor,
        minScale,
        minScale * 14
    );

    const worldX = (x - offsetX) / scale;
    const worldY = (y - offsetY) / scale;

    function applyZoom(nextScale) {
        scale = nextScale;

        offsetX = x - worldX * scale;
        offsetY = y - worldY * scale;

        requestDraw();
    }

    if (instant) {
        applyZoom(endScale);
        return;
    }

    targetScale = endScale;

    const duration = 240;
    const startTime = performance.now();

    function animate(now) {
        const t = Math.min(
            (now - startTime) / duration,
            1
        );

        // Smooth acceleration and deceleration
        const eased = t * t * (3 - 2 * t);

        applyZoom(
            startScale *
            Math.pow(endScale / startScale, eased)
        );

        if (t < 1) {
            zoomFrame = requestAnimationFrame(animate);
        } else {
            zoomFrame = 0;
            targetScale = null;
        }
    }

    zoomFrame = requestAnimationFrame(animate);
}

function animateMapView(endScale, endX, endY) {
    cancelZoom();

    const startScale = scale;
    const startX = offsetX;
    const startY = offsetY;

    const duration = 650;
    const startTime = performance.now();

    targetScale = endScale;

    function animate(now) {
        const t = Math.min(
            (now - startTime) / duration, 1
        );

        // Smooth acceleration and deceleration
        const eased = t * t * (3 - 2 * t);

        scale = startScale *
            Math.pow(endScale / startScale, eased);

        offsetX = startX + (endX - startX) * eased;
        offsetY = startY + (endY - startY) * eased;

        requestDraw();

        if (t < 1) {
            zoomFrame = requestAnimationFrame(animate);
        } else {
            zoomFrame = 0;
            targetScale = null;
        }
    }

    zoomFrame = requestAnimationFrame(animate);
}
    function centerZoom(factor){const {w,h}=size();zoomAt(factor,w/2,h/2);}
    control('−','Zoom out',()=>centerZoom(1/1.5));
    control('+','Zoom in',()=>centerZoom(1.5));
    control('Full View', 'Show the full map', () => {
    select.value = 'all';
    select.dispatchEvent(new Event('change'));
});
    select.addEventListener('change', () => {
    cancelZoom();

    selected = select.value;

    if (selected === 'all') {
        active = null;

        const { w, h } = size();

        animateMapView(
            minScale,
            (w - width * minScale) / 2,
            (h - HEIGHT * minScale) / 2
        );

        requestDraw();
        return;
    }

    const r = records[Number(selected)];

    showDetail(r);

    if (!r.actual && !r.alternate) {
        requestDraw();
        return;
    }

    const { w, h } = size();

    const points=[r.actual,r.alternate,r.guessPoint].filter(Boolean);
    const p=[Math.min(...points.map(v=>v[0])),Math.min(...points.map(v=>v[1]))];
    const q=[Math.max(...points.map(v=>v[0])),Math.max(...points.map(v=>v[1]))];

    const nextScale = clamp(
        Math.min(
            (w - 140) / Math.max(1, Math.abs(p[0] - q[0])),
            (h - 100) / Math.max(1, Math.abs(p[1] - q[1])),
            minScale * 7
        ),
        minScale,
        minScale * 14
    );

    const nextX =
        w / 2 - (p[0] + q[0]) * nextScale / 2;

    const nextY =
        h / 2 - (p[1] + q[1]) * nextScale / 2;

    animateMapView(nextScale, nextX, nextY);
});
    viewport.addEventListener('wheel',e=>{
      e.preventDefault();const box=viewport.getBoundingClientRect();
      zoomAt(Math.exp(-clamp(e.deltaY,-180,180)*.003),e.clientX-box.left,e.clientY-box.top);
    },{passive:false});
    const pointers=new Map();let moved=false,suppressClick=false;
    function position(e){const b=viewport.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top};}
    function pinch(){
      const [a,b]=pointers.values();
      return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)};
    }
    viewport.addEventListener('pointerdown',e=>{
      if(e.pointerType==='mouse'&&e.button!==0)return;
      if(!pointers.size){moved=false;suppressClick=false;}
      pointers.set(e.pointerId,position(e));
      if(!e.target.closest('button'))viewport.setPointerCapture(e.pointerId);
    });
    viewport.addEventListener('pointermove',e=>{
      if(!pointers.has(e.pointerId))return;
      const old=pointers.get(e.pointerId),pos=position(e);
      if(Math.hypot(pos.x-old.x,pos.y-old.y)>2)moved=true;
      if(pointers.size>=2){
        const prev=pinch();pointers.set(e.pointerId,pos);const next=pinch();
        if(prev.d>0){zoomAt(next.d/prev.d,prev.x,prev.y,true);
          offsetX+=next.x-prev.x;offsetY+=next.y-prev.y;}
        moved=true;
      }else{pointers.set(e.pointerId,pos);offsetX+=pos.x-old.x;offsetY+=pos.y-old.y;}
      if(moved){viewport.classList.add('cr-map-dragging');if(!viewport.hasPointerCapture(e.pointerId))viewport.setPointerCapture(e.pointerId);}
      requestDraw();
    });
    function finish(e){
      pointers.delete(e.pointerId);
      if(!pointers.size){viewport.classList.remove('cr-map-dragging');suppressClick=moved;setTimeout(()=>{suppressClick=false;},0);}
    }
    viewport.addEventListener('pointerup',finish);viewport.addEventListener('pointercancel',finish);viewport.addEventListener('lostpointercapture',finish);
    // Keyboard map navigation without interfering with focused marker buttons.
    viewport.addEventListener('keydown',e=>{
      if(e.target!==viewport)return;
      switch(e.key){
        case '+':case '=':centerZoom(1.5);break;
        case '-':centerZoom(1/1.5);break;
        case 'Home':reset();break;
        case 'ArrowLeft':offsetX+=50;break;
        case 'ArrowRight':offsetX-=50;break;
        case 'ArrowUp':offsetY+=50;break;
        case 'ArrowDown':offsetY-=50;break;
        default:return;
      }
      e.preventDefault();requestDraw();
    });
    const observer=new ResizeObserver(()=>{
      const {w,h}=size();if(!w||!h)return;
      if(!initialized){reset();return;}
      const wasAtFit=Math.abs(scale-minScale)<.001;
      minScale=Math.min(w/width,h/HEIGHT);
      if(wasAtFit){reset();return;}
      scale=clamp(scale,minScale,minScale*14);requestDraw();
    });
    observer.observe(viewport);
    dispose = () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    cancelZoom();
};
    reset();
  }
  window.clownSurvivealMap={render,clear,sampleLocation:name=>{const p=sample(name);return p?[...p]:null;},mapWidth:WIDTH,mapHeight:HEIGHT,extendedWidth:EXTENDED_WIDTH};
})();
