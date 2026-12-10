const getManualIndex = require("./manualindexitems.js");

module.exports = async () => {
  const sections = await getManualIndex();

  return sections.flatMap((section) => [
    ...(section.sectionindex
      ? [{
          ...section.sectionindex,
          type: "sectionindex",
        }]
      : []),

    ...section.manualpages.map((page) => ({
      ...page,
      type: "manualpage",
    })),
  ]);
};
