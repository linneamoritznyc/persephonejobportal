/** Local jobs that need a degree, a licence or a manager background she does not have. Substitute (vikarie) roles stay open. */
export const NEEDS_LICENCE = /förskollärare|(?<!vikarie\w*\s)lärare i|^lärare|speciallärare|sjuksköterska|barnmorska|läkare|tandläkare|psykolog|socionom|fysioterapeut|arbetsterapeut|apotekare|ingenjör|arkitekt|jurist|chef\b|chefer\b|förvaltningschef|områdeschef|enhetschef|rektor|elektriker|behandlingspedagog|kurator/i;

export const needsLicence = (title: string) => NEEDS_LICENCE.test(title) && !/vikari/i.test(title);
