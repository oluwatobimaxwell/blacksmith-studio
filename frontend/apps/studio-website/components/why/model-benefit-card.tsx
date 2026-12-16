'use client'

import { Box } from '@chakra-ui/react'
import { Text } from '@ui-kit/atoms'
import { MODEL_BENEFIT } from '@/data/why/model-benefit'
import { WALLPAPER_STYLE } from '@/lib/backdrops'

/** The model the studio runs on, on its own wallpaper. */
export function ModelBenefitCard() {
  return (
    <Box
      position="relative"
      overflow="hidden"
      p={{ base: 'lg', md: 'xxl' }}
      borderRadius="20px"
      color="white"
      style={WALLPAPER_STYLE[MODEL_BENEFIT.wallpaper]}
    >
      <Box position="absolute" inset={0} bgGradient="linear(to-r, blackAlpha.600, blackAlpha.200)" aria-hidden />
      <Box position="relative" maxW="720px">
        <Text
          fontSize="12.5px"
          fontWeight={500}
          letterSpacing="0.08em"
          textTransform="uppercase"
          color="whiteAlpha.800"
        >
          {MODEL_BENEFIT.eyebrow}
        </Text>
        <Text
          as="h2"
          mt="sm"
          fontSize={{ base: '28px', md: '40px' }}
          fontWeight={500}
          letterSpacing="-0.035em"
          lineHeight="1.15"
        >
          {MODEL_BENEFIT.title}
        </Text>
        <Text mt="md" fontSize={{ base: '16px', md: '17.5px' }} lineHeight="1.6" color="whiteAlpha.900">
          {MODEL_BENEFIT.body}
        </Text>
        <Text mt="lg" fontSize="14.5px" color="whiteAlpha.800">
          {MODEL_BENEFIT.others}
        </Text>
      </Box>
    </Box>
  )
}
