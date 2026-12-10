const cachedPostFetch = require('../src/cachedPostFetch');
const smartTruncate = require("smart-truncate");
const getIssueMonthYear = require("../src/getIssueMonthYear.js");
const makeTitleSlug = require("../src/makeTitleSlug.js");
const parseAuthors = require("../src/parseAuthors.js");
const stripTags = require("striptags");

const { imageData, linkedStoryData, linkedStoryDataWithImage } = require("./_fragments.js");

const complementaryColours = {
	jannar: "#994d33",
	frar: "#99337a",
	marzu: "#779933",
	april: "#339977",
	mejju: "#993338",
	"ġunju": "#336b99",
	lulju: "#529933",
	awwissu: "#998d33",
	settembru: "#339999",
	ottubru: "#743399",
	novembru: "#339955",
	"diċembru": "#334499"
};

async function getHomepage() {
	let homepage, diaryEntries;
	const fetchStatus = process.env.NODE_ENV === 'development' ? 'PREVIEW' : 'LIVE';
	try {
		const data = await cachedPostFetch("https://cms.aphroconfuso.mt/graphql", {
			body: JSON.stringify({
				query: `{
					homepage {
						data {
							attributes {
								layout
                appointment {
                  data {
                    attributes {
											dateTimePublication
											editorial
                    }
                  }
                }
								promos(pagination: { page: 1, pageSize: 12 }) {
									text
									blurbLines
									story {
										${linkedStoryData}
									}
								}
								poetryPromos(pagination: { page: 1, pageSize: 3 }) {
									text
									blurbLines
									story {
										${linkedStoryData}
									}
								}
								imagePromos(pagination: { page: 1, pageSize: 3 }) {
									text
									blurbLines
									imageCrop
									image {
										${imageData}
									}
									mobileImage {
										${imageData}
									}
									story {
										${linkedStoryDataWithImage}
									}
								}
							}
						}
					}
					diaryEntries: stories(
						publicationState: ${ fetchStatus }
						pagination: { page: 1, pageSize: 6 },
						sort: ["dateTimePublication:desc"],
						filters: {type: { eq: "Djarju"}}
					) {
						${linkedStoryData}
					}
				}`
			}),
		});
		const response = await data;

		if (response.errors) {
			let errors = response.errors;
			errors.map((error) => {
				console.log(error.message);
			});
			throw new Error("Problem fetching data at homepage.js");
		}
		homepage = response.data.homepage;
		diaryEntries = response.data.diaryEntries;
	} catch (error) {
		throw new Error(error);
	}

	const atts = homepage.data.attributes;
	const diaryPromos = diaryEntries;


	// +1 for book

	const layouts = {
		Layout_1: {
			diary: 1,
			image: 2,
			poem: 1,
			text: 11,
			lengths: [2300, 1200],
		},
		Layout_2: {
			diary: 2,
			image: 2,
			poem: 1,
			text: 11,
			lengths: [2150, 1200],
		},
		Layout_3: {
			diary: 2,
			image: 2,
			poem: 1,
			text: 11,
			lengths: [2150, 1200],
		},
		Layout_4: {
			diary: 2,
			image: 2,
			poem: 1,
			text: 11,
			lengths: [2150, 1200],
		},
		Layout_5: {
			diary: 3,
			image: 3,
			poem: 1,
			text: 11,
			lengths: [1200, 1200],
		},
		Layout_6: {
			diary: 3,
			image: 3,
			poem: 1,
			text: 11,
			lengths: [1230, 1200],
		},
		Layout_7: {
			diary: 3,
			image: 3,
			poem: 1,
			text: 11,
			lengths: [2150, 2150],
		},
		Layout_8: {
			diary: 1,
			image: 2,
			poem: 1,
			text: 11,
			lengths: [2150, 1200],
		},
		Layout_9: {
			diary: 3,
			image: 3,
			poem: 1,
			text: 11,
			lengths: [2150, 2150],
		},
	}

	const layoutConfig = layouts[atts.layout];

	// REFACTOR ... use processPromos?
	const promosFormatted = (promos, includesImages, number, lengths) => {
		const result = promos.length && promos.slice(0, number).map((promo, index) => {
			const storyAtts = (promo.story && promo.story.data.attributes) || promo.attributes;
			const authorsType = storyAtts.authorsType && storyAtts.authorsType.replace(/\_.*/, '') || 'solo';
			const { authors, authorsString } = storyAtts.authors.data.length && parseAuthors(storyAtts.authors.data, authorsType);
			const translator = storyAtts.translators.data.length && storyAtts.translators.data[0].attributes;
			const translatorFullName = !!translator && (translator.displayName || `${ translator.forename }${ translator.initials ? ' ' + translator.initials + ' ' : ' ' }${ translator.surname }`);
			const promoSequenceData = storyAtts.sequence && storyAtts.sequence.data;
			const descriptionLength = lengths && lengths[index] || 9999;
			const title = !!promoSequenceData ? promoSequenceData.attributes.title : storyAtts.title;

			// REFACTOR: rationalise titles mainTitle, subtitle, metaTitle, displayTitle, reportingTitle, fixPodcastTitle
			let [mainTitle, subtitle] = title.split(/(?<!:):(?!:)/);
			mainTitle = mainTitle.replace(/:: /, ": ");

			// REFACTOR: Save externally
			const fixReportingTitle = (formattedPromo) => {
				const { type, sequenceEpisodeNumber, author, title } = formattedPromo;
				if (type === 'Djarju') return `Djarju #${ sequenceEpisodeNumber } ${ author }`;
				if (!!sequenceEpisodeNumber) return `${ title } #${ sequenceEpisodeNumber }`;
				return title;
			}
			let formattedPromo = {
				authorsType,
				authorsString,
				authors,
				bookOrderable: storyAtts.isBook?.bookOrderable,
				blurbLines: promo.blurbLines,
				collections: storyAtts.collections && storyAtts.collections.data.map(collection => { return { id: collection.id, title: collection.attributes.title }}),
				cssClass: storyAtts.type === 'Poezija' ? 'body-text poetry' : 'body-text',
				description: smartTruncate(promo.text || storyAtts.description, descriptionLength),
				subjectDate: storyAtts.diaryDate,
				id: promo.story && promo.story.data.id || promo.id,
				isSequenceEpisode: !!promoSequenceData,
				isTypeTerm: storyAtts.type === 'Terminu',
				issueMonth: getIssueMonthYear(storyAtts.dateTimePublication).month,
				issueMonthYear: getIssueMonthYear(storyAtts.dateTimePublication).monthYear,
				mainTitle,
				mobilePriority: promo.mobilePriority || 9,
				podcastUrl: storyAtts.podcastUrl,
				sequenceEpisodeNumber: storyAtts.sequenceEpisodeNumber,
				sequenceEpisodeTitle: !!promoSequenceData && storyAtts.title,
				slug: storyAtts.pageUrl || makeTitleSlug(
					storyAtts.title,
					authorsString,
					translatorFullName,
					promoSequenceData && promoSequenceData.attributes.title,
					storyAtts.sequenceEpisodeNumber,
					storyAtts.diaryDate,
					!!promoSequenceData && storyAtts.title,
					storyAtts.type
				),
				subtitle,
				title,
				translator: translatorFullName,
				type: storyAtts.type,
			};

			formattedPromo.reportingTitle = fixReportingTitle(formattedPromo);

			if (includesImages) {
				const promoImageData = promo && promo.image.data[0] || storyAtts.promoImage.data;
				const promoImageMobileData = promo.imageMobile && promo.imageMobile.data[0] || storyAtts.promoImageMobile.data;
				formattedPromo.image = storyAtts.showImagePromo && promoImageData && promoImageData.attributes.formats,
				formattedPromo.imageMobile = storyAtts.showImagePromo && promoImageMobileData && promoImageMobileData.attributes.formats,
				formattedPromo.imageCrop = promo.imageCrop,
				formattedPromo.alternativeText = promoImageData.attributes.alternativeText
			}

			return formattedPromo;
		});
		return result;
	}

	const issueMonth = getIssueMonthYear(atts.appointment.data.attributes.dateTimePublication).month;

	// To prevent more than one piece by teh same author - not the cleanest way but the most efficient in practice
	const allDiaryEntries = promosFormatted(diaryPromos.data, false, layoutConfig.diary * 3);
	const seen = new Set(), filteredDiaryEntries = allDiaryEntries.filter(x => !seen.has(x.authorsString) && seen.add(x.authorsString));

	const homepageFormatted = {
		bookPromos: promosFormatted(atts.imagePromos.filter(i => i.story.data.attributes.isBook?.orderable), false, 1, layoutConfig.lengths),
		complementaryMonthColour: complementaryColours[issueMonth.toLowerCase()],
		diaryEntries: filteredDiaryEntries.slice(0, layoutConfig.diary),
		editorial: stripTags(atts.appointment.data.attributes.editorial, ['p', 'mark', 'span']),
		imagePromos: promosFormatted(atts.imagePromos.filter(i => !i.story.data.attributes.isBook?.orderable), true, layoutConfig['image']),
		issueMonth,
		issueMonthYear: getIssueMonthYear(atts.appointment.data.attributes.dateTimePublication).monthYear,
		layout: atts.layout,
		poetryPromos: promosFormatted(atts.poetryPromos, false, layoutConfig.poem),
		promos: promosFormatted(atts.promos, false, layoutConfig.text, layoutConfig.lengths),
	};

	console.log(homepageFormatted.bookPromos);

	return homepageFormatted;
}

module.exports = getHomepage;
