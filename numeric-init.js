'use strict';
initNumericPanel('diagnose-numeric',diagnoseRanges,update);
initNumericPanel('machine-numeric',machineRanges,()=>{$('vlist').scrollTop=0;drawVariants()});
// Keep the result list visible on small/short screens: only one machine filter chooser opens.
for(const [a,b] of [['tag-filter','machine-numeric'],['machine-numeric','tag-filter']]){
 $(a).addEventListener('toggle',()=>{if($(a).open)$(b).open=false});
}
